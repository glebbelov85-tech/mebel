#!/usr/bin/env python3
"""Собирает веб-часть приложения "Мебельщик" из готового сайта (корень репозитория).

    python3 build_app.py android  [ПАПКА_ВЫВОДА]   (по умолчанию www/android)
    python3 build_app.py windows  [ПАПКА_ВЫВОДА]   (по умолчанию www/windows)

Что делает:
  1. Берёт из собранного сайта только инструменты мастера: главная (konstruktor/), калькулятор с замером,
     конфигуратор, КП и договор, раскрой, учёт заказов, блокнот мастера и общие файлы shared/.
     Витрины, отзывы, демо и прочее служебное сайта в приложение не попадают.
  2. Кладёт библиотеки внутрь (three.js, SheetJS, pdf.js, шрифты), чтобы всё работало без интернета.
  3. Убирает надписи сайта ("тестовая версия", отзывы, проверку обновлений) и вставляет app/app.js -
     мост к телефону или Windows: сохранение файлов, голос, пробный период.
Каждая правка проверяется: если в сайте что-то поменялось и правка не нашла свой текст, сборка падает
с понятной ошибкой - тогда надо поправить правку здесь.

Сайт перед этим должен быть собран как обычно (python3 site/build.py . из корня репозитория).
"""
import json, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
NM = os.path.join(HERE, "node_modules")

PLATFORM = sys.argv[1] if len(sys.argv) > 1 else "android"
assert PLATFORM in ("android", "windows"), "платформа: android или windows"
OUT = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else os.path.join(HERE, "www", PLATFORM)
APP_VERSION = json.load(open(os.path.join(HERE, "package.json"), encoding="utf-8"))["version"]

PAGES = ["konstruktor", "kalkulyator", "konfigurator", "kp", "raskroy", "zakazy", "bloknot"]
SHARED = ["shared/site.js", "shared/site.css", "shared/golos.js", "shared/mebel-order.js"]


def rd(p): return open(p, encoding="utf-8").read()
def wr(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w", encoding="utf-8").write(s)


def sub(s, old, new, where, count=1, regex=False):
    """Замена с проверкой: текст обязан найтись (count=0 - сколько угодно, но хотя бы один раз)."""
    n = len(re.findall(old, s, flags=re.S)) if regex else s.count(old)
    if n == 0 or (count and n != count):
        raise SystemExit("ПРАВКА НЕ ПОДОШЛА (%s): нашлось %d раз, ожидалось %s:\n  %s" % (where, n, count or ">=1", old[:160]))
    return re.sub(old, new, s, flags=re.S) if regex else s.replace(old, new)


# ---------------- 1. копия нужных страниц ----------------
if os.path.isdir(OUT): shutil.rmtree(OUT)
os.makedirs(OUT)
for p in PAGES:
    shutil.copytree(os.path.join(REPO, p), os.path.join(OUT, p), ignore=shutil.ignore_patterns("demo", "*.md"))
for f in SHARED:
    os.makedirs(os.path.dirname(os.path.join(OUT, f)), exist_ok=True)
    shutil.copy(os.path.join(REPO, f), os.path.join(OUT, f))

# ---------------- 2. библиотеки внутрь ----------------
V = os.path.join(OUT, "vendor")
def cp(src, dst):
    os.makedirs(os.path.dirname(os.path.join(V, dst)), exist_ok=True)
    shutil.copy(os.path.join(NM, src), os.path.join(V, dst))
cp("three/build/three.module.js", "three-0.187/three.module.js")
cp("three/build/three.core.js", "three-0.187/three.core.js")
cp("three/examples/jsm/controls/OrbitControls.js", "three-0.187/jsm/controls/OrbitControls.js")
cp("three180/build/three.module.min.js", "three-0.180/three.module.min.js")
cp("three180/build/three.core.min.js", "three-0.180/three.core.min.js")
cp("@e965/xlsx/dist/xlsx.full.min.js", "xlsx/xlsx.full.min.js")
cp("pdfjs-dist/build/pdf.min.js", "pdfjs/pdf.min.js")
cp("pdfjs-dist/build/pdf.worker.min.js", "pdfjs/pdf.worker.min.js")
for lic, dst in [("three/LICENSE", "three-0.187/LICENSE"), ("@e965/xlsx/LICENSE", "xlsx/LICENSE"), ("pdfjs-dist/LICENSE", "pdfjs/LICENSE")]:
    if os.path.exists(os.path.join(NM, lic)): cp(lic, dst)

# шрифты: кириллица + латиница, только нужные начертания
FONTS = {"golos-text": [400, 500, 600, 700], "manrope": [400, 500, 600, 700, 800], "jetbrains-mono": [400, 600]}
css = []
for fam, weights in FONTS.items():
    base = os.path.join(NM, "@fontsource", fam)
    for w in weights:
        for subset in ("cyrillic", "latin"):
            block = rd(os.path.join(base, "%s-%d.css" % (subset, w)))
            for fn in re.findall(r"url\(\./files/([^)]+)\)", block):
                if fn.endswith(".woff2"): cp("@fontsource/%s/files/%s" % (fam, fn), "fonts/" + fn)
            block = re.sub(r"url\(\./files/([^)]+\.woff)\) format\('woff'\)", "", block)
            block = block.replace("url(./files/", "url(./").replace("),\n  ;", ");").replace("), ;", ");")
            block = re.sub(r",\s*;", ";", block)
            css.append(block)
    shutil.copy(os.path.join(base, "LICENSE"), os.path.join(V, "fonts", "LICENSE-" + fam))
wr(os.path.join(V, "fonts", "fonts.css"), "\n".join(css))

CDN = [
    ("https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js", "vendor/three-0.187/three.module.js"),
    ("https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/", "vendor/three-0.187/jsm/"),
    ("https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js", "vendor/three-0.180/three.module.min.js"),
    ("https://unpkg.com/three@0.180.0/build/three.module.min.js", "vendor/three-0.180/three.module.min.js"),
    ("https://cdn.jsdelivr.net/npm/@e965/xlsx@0.20.3/dist/xlsx.full.min.js", "vendor/xlsx/xlsx.full.min.js"),
    ("https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js", "vendor/pdfjs/pdf.min.js"),
    ("https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js", "vendor/pdfjs/pdf.worker.min.js"),
]
FONT_LINK = re.compile(r'<link rel="preconnect" href="https://fonts\.googleapis\.com">\s*<link href="https://fonts\.googleapis\.com/css2\?[^"]+" rel="stylesheet">')

# ---------------- 3. правки текстов ----------------
SIGN_APP = "Мебельщик " + APP_VERSION + ". © 2026 Наумов.soft. Все права защищены."
TERMS_APP = [
    "Программа \"Мебельщик\" - калькулятор мебели, замер голосом, конфигуратор, КП и договор, карта раскроя, учёт заказов и блокнот мастера.",
    "Ваши заказы, цены и клиенты хранятся только на этом устройстве и никуда не отправляются. Переносить их на другое устройство можно файлом заказа.",
    "Тексты, расчёты и формулы, дизайн, интерфейс и код программы защищены, все права на них сохраняются. Нельзя перепродавать программу, копировать и выдавать за своё.",
    "Расчёты носят справочный характер: перед заказом материалов проверяйте размеры и цены.",
    "Сторонние части остаются под своими лицензиями: three.js (MIT) - 3D, pdfmake (MIT) - PDF документов, pdf.js (Apache 2.0) - чтение PDF, Tesseract.js (Apache 2.0) - чтение текста с фото, SheetJS (Apache 2.0) - таблицы Excel, шрифты Golos Text, Manrope и JetBrains Mono (SIL Open Font License 1.1).",
    "Вопросы и предложения: g_belov85@mail.ru",
]


def patch_site_js(s):
    w = "shared/site.js"
    s = sub(s, r"var VER = \{.*?\};", "var VER = null;", w, regex=True)                       # без проверки обновлений сайта
    s = sub(s, "    h += '<a class=\"ms-fb\" href=\"' + root() + 'otzyv/\">Оставить отзыв о тестовой версии</a>';\n", "", w)
    s = sub(s, 'var SIGN = "Разработка в тестовом режиме. Все права защищены."', "var SIGN = " + json.dumps(SIGN_APP, ensure_ascii=False), w)
    s = sub(s, r"var TERMS = \[.*?\n  \];", "var TERMS = " + json.dumps(TERMS_APP, ensure_ascii=False) + ";", w, regex=True)
    s = sub(s, "function urlOf(id) {", 'function urlOf(id) { if (id === "start" || id === "instrumenty" || id === "vitriny") id = "home";', w)
    s = sub(s, 'id === "home" ? "Конструктор"', 'id === "home" ? "Главная"', w)
    s = sub(s, '    home: ["Конструктор", "konstruktor/", "instr"],\n    bloknot: ["Блокнот мастера", "bloknot/", "instr"],',
            '    home: ["Главная", "konstruktor/", null],\n    bloknot: ["Блокнот мастера", "bloknot/", "home"],', w)
    s = sub(s, "title=\"Назад: все инструменты Конструктора\">' + BACK + '<span>Конструктор</span></a>", "title=\"На главную\">' + BACK + '<span>Главная</span></a>", w)
    s = sub(s, '    if (/^отзыв|оставить отзыв|написать отзыв/.test(t)) { setTimeout(function () { location.href = root() + "otzyv/"; }, 400); return "Открываю отзыв"; }\n', "", w)
    # в приложении витрин нет: в списке вариантов только конструктор и блокнот
    s = sub(s, r'    \{ id: "v3", n: 3, name: "Витрина мастера".*?\n  \];', "\n  ];", w, regex=True)
    s = sub(s, r'\[/витрин\|вариант \(3\|три\)\|третий вариант/, "vitriny"\], ', "", w, regex=True)
    return s


def patch_home(s):
    w = "konstruktor/index.html"
    s = sub(s, "<title>Мебельный конструктор - инструменты для мебельщика</title>", "<title>Мебельщик</title>", w)
    s = sub(s, '      <a class="beta" href="otzyv/"><span class="bl">Тестовая версия - </span>ваш отзыв</a>\n', "", w)
    s = sub(s, '<span class="pn">Мебельный конструктор</span>', '<span class="pn">Мебельщик</span>', w)
    # "Ссылка клиенту" ведёт на сайт - в приложении вместо неё Блокнот мастера (клиенту конфигуратор показывают на своём экране)
    s = sub(s, r'      <button class="q" type="button" data-copy="konfigurator">.*?</button>\n',
            '      <a class="q" href="bloknot/">\n        <span class="qi"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M6 2h11a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1 4v2h9V6zm0 4v2h9v-2zm0 4v2h6v-2z"/></svg></span>\n'
            '        <b>Блокнот мастера</b><span>По эскизу: замеры, нюансы, правки</span>\n      </a>\n', w, regex=True)
    s = sub(s, r"var sub = p\.id === \"konfigurator\" \?.*?: \"\";", 'var sub = p.id === "konfigurator" ? \'<div class="sub"><span>Дайте клиенту экран: он сам подберёт размеры и цвета</span></div>\' : "";', w, regex=True)
    s = sub(s, " Работает в Chrome, Edge и Safari.", " Нужен интернет.", w)
    s = sub(s, r'        <details><summary>Как поставить сайт на телефон как приложение\?</summary>.*?</details>\n', "", w, regex=True)
    s = sub(s, "лежат в памяти этого браузера, на сервер они не уходят", "хранятся только на этом устройстве и никуда не отправляются", w)
    s = sub(s, r"<details><summary>Что видит клиент по ссылке\?</summary><p>.*?</p></details>",
            "<details><summary>Как показать заказ клиенту?</summary><p>Откройте конфигуратор и дайте клиенту телефон или сядьте вместе за компьютер: он сам подберёт размеры, фасады и столешницу в 3D. Ваших цен закупки он не видит. КП и договор можно сохранить в PDF и отправить в мессенджер.</p></details>", w, regex=True)
    s = sub(s, r'  <p><a href="otzyv/">Оставить отзыв или идею</a>.*?</p>\n  <a href="kalkulyator/demo/">.*?\n', "", w, regex=True)
    s = sub(s, '<p class="copy" data-sign>Разработка в тестовом режиме. Все права защищены. ', '<p class="copy" data-sign>' + SIGN_APP + " ", w)
    s = sub(s, 'Мои заказы</b><span>Этапы, оплаты, напоминания</span>', 'Мои заказы</b><span>Этапы, оплаты, напоминания</span>', w)
    return s


def patch_bloknot(s):
    w = "bloknot/index.html"
    s = sub(s, r'  <p>Вариант 2, Блокнот мастера - .*?</p>\n  <p><a href="\.\./otzyv/">Оставить отзыв или идею</a></p>\n',
            "  <p>Блокнот мастера - для работы по эскизу: любые замеры и нюансы, правки клиента, ТЗ для цеха. <a href=\"../konstruktor/\">На главную</a></p>\n", w, regex=True)
    s = sub(s, '<p class="copy" data-sign>Разработка в тестовом режиме. Все права защищены. ', '<p class="copy" data-sign>' + SIGN_APP + " ", w)
    return s


def patch_bloknot_js(s):
    return sub(s, '"</span><span>Разработка в тестовом режиме</span></div></div>"', '"</span><span>Мебельщик</span></div></div>"', "bloknot/bloknot.js")


# фразы для случая "в этом браузере нет распознавания речи" - в приложении советовать Chrome бессмысленно
VOICE_TXT = {
    "android": [("Браузер не дал включить распознавание речи. Попробуйте Chrome или напишите текстом.",
                 "На телефоне нет службы распознавания речи. Установите приложение Google (голосовой ввод) или напишите текстом."),
                ("Нет доступа к микрофону. Разрешите микрофон для этого сайта (значок слева от адреса) или напишите текстом.",
                 "Нет доступа к микрофону. Разрешите микрофон для Мебельщика в настройках телефона или напишите текстом."),
                ("Браузер не распознаёт русскую речь. Попробуйте Chrome.", "Телефон не распознаёт русскую речь. Добавьте русский язык в голосовом вводе Google.")],
    "windows": [],
}


# В программе нет "браузера" для мастера: подписи про память браузера - на понятные
BRAUZER = [("Хранятся в этом браузере на этом устройстве", "Хранятся на этом устройстве"), ("в этом браузере", "на этом устройстве"),
           ("этого браузера", "этого устройства"), ("Память браузера", "Память программы"), ("памяти браузера", "памяти программы"),
           ("Обновите браузер", "Обновите программу"), ("Этот браузер не умеет", "Программа не умеет"), ("в браузере нет места", "на устройстве нет места"),
           ("Если очистить браузер", "Если удалить программу"), ("при очистке браузера", "при удалении программы"),
           ("работает прямо в браузере", "работает прямо в программе"), ("Работает прямо в браузере", "Работает прямо в программе")]


def words(s):
    for a, b in BRAUZER: s = s.replace(a, b)
    return s


def patch_common(s, name, depth):
    """Все страницы: библиотеки локально, app.js первым скриптом."""
    pre = "../" * depth
    for a, b in CDN:
        s = s.replace(a, pre + b)
    s = FONT_LINK.sub('<link rel="stylesheet" href="%svendor/fonts/fonts.css">' % pre, s)
    for a, b in VOICE_TXT[PLATFORM]:
        s = s.replace(a, b)
    s = s.replace("В этом браузере нет распознавания речи. Откройте сайт в Chrome или диктуйте через микрофон на клавиатуре телефона",
                  "Голосовой ввод здесь недоступен. Диктуйте через микрофон на клавиатуре телефона" if PLATFORM == "android" else "Голосовой ввод есть в версии для телефона. Здесь впишите ответ текстом")
    s = s.replace("Этот браузер не распознаёт речь - нажмите микрофон на клавиатуре телефона",
                  "Голосовой ввод недоступен - нажмите микрофон на клавиатуре телефона" if PLATFORM == "android" else "Голосовой ввод есть в версии для телефона - здесь впишите текстом")
    base = re.search(r'<base href="\.\./">', s)
    tag = '<link rel="stylesheet" href="%sapp/app.css">\n<script src="%sapp/app.js"></script>\n' % (("", "") if base else (pre, pre))
    if base:
        s = s[:base.end()] + "\n" + tag + s[base.end():]
    else:
        i = s.find('<meta charset="UTF-8">')  # только первое: дальше этот текст бывает внутри строк JS (документы для печати)
        if i < 0 or i > s.find("</head>"): raise SystemExit("нет <meta charset> в head: " + name)
        i += len('<meta charset="UTF-8">'); s = s[:i] + "\n" + tag + s[i:]
    return s


site_js = os.path.join(OUT, "shared/site.js")
wr(site_js, patch_site_js(rd(site_js)))
bj = os.path.join(OUT, "bloknot/bloknot.js")
wr(bj, patch_bloknot_js(rd(bj)))
for root, dirs, files in os.walk(OUT):
    for fn in files:
        p = os.path.join(root, fn)
        rel = os.path.relpath(p, OUT).replace(os.sep, "/")
        if rel.startswith("vendor/"): continue
        if fn.endswith(".html"):
            s = rd(p)
            if rel == "konstruktor/index.html": s = patch_home(s)
            if rel == "bloknot/index.html": s = patch_bloknot(s)
            s = words(patch_common(s, rel, rel.count("/")))
            wr(p, s)
        elif fn.endswith(".js") and not rel.startswith("kp/lib/"):
            s = rd(p); s2 = words(s)
            for a, b in CDN: s2 = s2.replace(a, "../" + b)
            if s2 != s: wr(p, s2)

# корень приложения - сразу главная
wr(os.path.join(OUT, "index.html"), '<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
   '<title>Мебельщик</title><style>html,body{margin:0;background:#24302c}</style><script>location.replace("konstruktor/");</script></head><body></body></html>\n')

# мост к устройству
appjs = rd(os.path.join(HERE, "app", "app.js")).replace("__PLATFORM__", PLATFORM).replace("__VERSION__", APP_VERSION)
wr(os.path.join(OUT, "app", "app.js"), appjs)
shutil.copy(os.path.join(HERE, "app", "app.css"), os.path.join(OUT, "app", "app.css"))

# ---------------- 4. проверка: ничего не тянется из интернета, нет ссылок на вырезанные разделы ----------------
bad = []
for root, dirs, files in os.walk(OUT):
    for fn in files:
        if not fn.endswith((".html", ".js", ".css")): continue
        p = os.path.join(root, fn); rel = os.path.relpath(p, OUT)
        if rel.startswith("vendor") or rel.startswith(os.path.join("kp", "lib")): continue
        s = rd(p)
        for m in re.finditer(r"(cdn\.jsdelivr\.net|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)[^\"' ]*", s):
            if "tesseract" in m.group(0): continue  # чтение замера с фото - только с интернетом (сказано в описании)
            bad.append("%s: %s" % (rel, m.group(0)[:90]))
        for m in re.finditer(r"\.\./(otzyv|vitrina|vitriny|krasnodar|instrumenty)/", s):
            bad.append("%s: ссылка на вырезанный раздел %s" % (rel, m.group(0)))
if bad:
    raise SystemExit("ОСТАЛИСЬ ВНЕШНИЕ ЗАВИСИМОСТИ:\n  " + "\n  ".join(bad))

size = sum(os.path.getsize(os.path.join(r, f)) for r, d, fs in os.walk(OUT) for f in fs)
print("Готово: %s (%s), %.1f МБ" % (OUT, PLATFORM, size / 1e6))
