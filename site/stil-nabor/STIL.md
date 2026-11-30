# Стиль "Витрина": подробное описание

Это описание стиля, на котором построен набор: откуда взялось каждое число и почему сделано так, а не иначе. Готовый код - в папках `css/` и `js/` рядом, примеры - в `shablony/`. Если отдаёте стиль Claude в другом проекте, этого файла и архива набора достаточно.

Стиль родился на клиентской витрине мебельного мастера (вариант 13 "Просто", тема "Кино"), его проверяли на живых людях, в основном с телефона. В описании остались ссылки на эти решения ("пробовали - не взяли"), чтобы их не повторять.

Соответствие классов: в описании ниже элементы названы коротко (`.btn`, `.ln`, `.burger`, `.menu`), в наборе у них префикс `v-` (`.v-btn`, `.v-ln`, `.v-burger`, `.v-menu`). Переменные `--kr-*` служебных экранов в наборе слиты с основными (`--bg`, `--line2`, `--faint`, `--ok`, `--err`).

---

## 1. Суть стиля в десяти правилах

1. **Тёмно и спокойно.** Почти чёрный тёплый графит (`#0F0F0E`-`#121211`), светлый тёплый текст (`#F1EEE8`). Никаких ярких цветов, неоновых градиентов, цветных плашек.
2. **Тонкие линии вместо иконок.** Меню - две тонкие полоски, закрыть - тонкая стрелка, ссылки - "линия + слово", разделители - линия в 1 px. Шестерёнок, гамбургеров из трёх жирных полос, цветных значков нет.
3. **Тонкий шрифт.** Текст Jost весом 300. Заголовки - антиква Playfair Display весом 400. Жирное - не больше 500.
4. **Мелкие подписи прописными с разрядкой.** Кнопки, пункты меню, подписи: 10-13 px, `text-transform: uppercase`, `letter-spacing` от .12em до .34em.
5. **Без скруглений и теней.** Кнопки, карточки, фото - прямые углы (`border-radius: 0`), без `box-shadow`. Круглые только маленькие кнопки-значки 44 px поверх фото.
6. **Одна главная кнопка на экране.** Она светлая (заливка или светлая рамка), все остальные - тонкая рамка или просто "линия + слово".
7. **Много воздуха.** Боковой отступ `clamp(18px, 4.2vw, 64px)`, ширина текста до 1180-1240 px, крупные паузы между разделами.
8. **Плавно, но в меру.** Появление по очереди, мягкие кривые, длительности 0.3-1.4 с. Анимируются только `transform` и `opacity` (и `clip-path` для шторок).
9. **Сначала загрузка, потом показ.** Пока не загружены картинки и шрифты, видна только тонкая линия-ожидание. Потом всё проявляется разом, без рывков.
10. **Слабый телефон получает тот же вид, но без лишнего движения.** Три уровня качества, учёт "уменьшить движение" и экономии трафика.

---

## 2. Цвета

### Основная тёмная гамма (CSS-переменные витрины)

```css
:root{
  --bg:#121211;      /* фон экранов */
  --bg2:#181817;     /* фон полей ввода, второй слой */
  --card:#1F1E1C;    /* подложка карточек и фото, пока грузятся */
  --line:#34322F;    /* тонкие линии и рамки */
  --ink:#F1EEE8;     /* основной текст, главный "акцент" */
  --muted:#A6A198;   /* второстепенный текст, подписи */
  --acc:#E9E3D8;     /* акцент = светлая слоновая кость, НЕ золото */
  --acc-ink:#121211; /* текст на светлой кнопке */
}
```

Страница целиком в варианте "Просто" лежит на чуть более тёмном `#0F0F0E` (этот же цвет у низа видео-фона, подвала, под страницей при протягивании пальцем).

### Цвета служебных экранов

Вход по коду, кабинет владельца, настройки используют тот же набор (на витрине был префикс `--kr-`, в наборе это `--bg2`, `--card`, `--line2`, `--faint`, `--ok`, `--err`):

| Переменная | Значение | Для чего |
|---|---|---|
| `--kr-bg` | `#121211` | фон |
| `--kr-bg2` | `#181817` | поля ввода |
| `--kr-card` | `#1C1B1A` | карточки |
| `--kr-line` | `#34322F` | линии, рамки полей |
| `--kr-line2` | `#4A4743` | рамки кнопок, подчёркивание главного поля (код) |
| `--kr-ink` | `#F1EEE8` | текст, рамка главной кнопки |
| `--kr-muted` | `#A6A198` | пояснения |
| `--kr-faint` | `#77726B` | подсказки в полях, самые тихие подписи |
| `--kr-ok` | `#9CC3A6` | "хорошо" (приглушённый зелёный) |
| `--kr-err` | `#E3A08F` | ошибка (приглушённый терракотовый) |

### Полупрозрачные светлые линии поверх тёмного и видео

На тёмном фоне и поверх видео рамки и линии делаются не серым цветом, а светлым с прозрачностью - так они не "режут" картинку:

| Где | Значение |
|---|---|
| разделители в меню | `rgba(238,233,225,.16)` |
| левый край меню | `rgba(238,233,225,.10)` |
| линия под шапкой | `rgba(241,238,232,.12)` |
| рамка тихой кнопки | `rgba(241,238,232,.3)`-`.5` |
| рамка при наведении | `rgba(241,238,232,.8)`-`.85` |
| текст второго плана поверх видео | `rgba(241,238,232,.62)`-`.78` |
| подложка круглой кнопки поверх фото | `rgba(12,12,11,.45)` |
| подложка меню | `rgba(12,12,11,.74)` (на слабом телефоне `.9`) |
| подложка шапки после прокрутки | `rgba(15,15,14,.9)` |

### Светлый вариант (для отдельных разделов)

Если нужен светлый раздел (в теме "Кино" так сделаны разделы поверх главной), берётся "бумага":

```css
.light{
  --bg:#ECEAE5; --bg2:#F2F0EB; --card:#E3E0D9; --line:#D2CEC5;
  --ink:#1D1C1A; --muted:#6E6A63; --acc:#1D1C1A; --acc-ink:#F2F0EB;
}
```

В утверждённой клиентской витрине вся страница тёмная, светлый вариант - запасной.

### Чего нет

Золота, латуни, ярко-зелёной кнопки WhatsApp, цветных статусов. Даже кнопка мессенджера на витрине - светлая (`background: var(--ink); color: var(--bg)`), а не зелёная.

---

## 3. Шрифты

### Пара по умолчанию ("Классика")

| Роль | Шрифт | Вес | Запасные |
|---|---|---|---|
| Заголовки, название, крупные цифры | **Playfair Display** | 400 (курсив 400 для цитат) | Georgia, "Times New Roman", serif |
| Весь остальной текст | **Jost** | 300 (текст), 400, 500 (мелкие подписи прописными) | system-ui, -apple-system, "Segoe UI", Roboto, sans-serif |

Файлы шрифтов лежат рядом с сайтом (`fonts/*.woff2`, лицензия OFL), с Google Fonts ничего не грузится. Каждый шрифт разбит на два файла: кириллица и латиница (`unicode-range`), `font-display: swap`.

```css
@font-face{font-family:"Jost";src:url(fonts/jost-300-normal-cyrillic.woff2) format("woff2");
  font-weight:300;font-display:swap;unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116}
/* ...так же 400, 500, латиница; Playfair 400 normal и italic */
:root{
  --serif:"Playfair",Georgia,"Times New Roman",serif;
  --sans:"Jost",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
}
body{font-family:var(--sans);font-weight:300;font-size:16px;line-height:1.5;letter-spacing:.01em;
  -webkit-font-smoothing:antialiased}
b,strong{font-weight:500}
```

### Другие утверждённые пары (на витрине владелец выбирал пару сам в настройках)

Все с кириллицей, все OFL. Если в новом проекте нужен другой характер, берите отсюда:

| Название | Заголовки | Текст | Характер |
|---|---|---|---|
| Классика (по умолчанию) | Playfair Display | Jost | изящная антиква и спокойный текст |
| Тонкая антиква | Cormorant 300 | Jost | лёгкие высокие буквы, как в журналах об интерьере |
| Архитектура | Tenor Sans | Jost | строгие ровные буквы |
| Мода | Prata | Jost | контрастная антиква |
| Журнал | Lora | Inter | мягкая антиква и чёткий текст |
| Книга | PT Serif | PT Sans | привычные русские шрифты |
| Строгий | Manrope 300 | Manrope | один гротеск везде, тонкие заголовки |
| Современный | Montserrat 300 | Montserrat | широкие геометричные буквы |

Правило из кода: если заголовки гротеском, для них берут тонкое начертание (300) под видом 400 - крупные заголовки в обычном весе выглядят тяжело.

### Размеры и разрядка

| Элемент | Шрифт | Размер | Вес | Разрядка | Прописные |
|---|---|---|---|---|---|
| Название на заставке | serif | `clamp(38px, 6.6vw, 78px)`, line-height 1.05 | 400 | `-.005em` | нет |
| Название в шапке | serif | `clamp(19px, 1.7vw, 23px)` (телефон 15-18px) | 400 | `.005em` | нет |
| Заголовок первого экрана (h1) | serif | `clamp(30px, 3.6vw, 52px)` (телефон `clamp(28px, 8vw, 36px)`), lh 1.06 | 400 | `-.01em` | нет |
| Заголовок раздела (h2) | serif | `clamp(28px, 3.2vw, 44px)` | 400 | - | нет |
| Заголовок раздела на весь экран | serif | `clamp(34px, 5vw, 68px)`, lh 1 | 400 | `-.01em` | нет |
| Крупные цифры (статистика) | serif | `clamp(40px, 5vw, 64px)`, lh 1 | 400 | 0 | нет |
| Цитата (отзыв) | serif курсив | `clamp(20px, 2.2vw, 30px)`, lh 1.38 | 400 | - | нет |
| Подпись под фото, название карточки | serif | `clamp(17px, 1.5vw, 21px)` (телефон 15.5px), lh 1.2 | 400 | 0 | нет |
| Большой абзац ("о мастере") | sans | `clamp(19px, 2vw, 27px)`, lh 1.5 | 300 | - | нет |
| Основной текст | sans | 16px (описания 14.5px, lh 1.55) | 300 | `.01em` | нет |
| Пояснение под заголовком (lead) | sans | `clamp(14px, 1.25vw, 17px)` | 300 | `.02em` | нет |
| Надзаголовок (eyebrow) | sans | 10.5-11px | 500 | `.24em`-`.3em` | да |
| Кнопки | sans | 11-11.5px | 500 | `.2em` | да |
| Пункты меню | sans | `clamp(11px, 1.05vw, 13px)` | 300 | `.34em` | да |
| Контакты в меню | sans | 8.5px под значком | 400 | `.12em` | да |
| Подписи в описании (dt) | sans | 10.5px | 500 | `.16em` | да |
| Подвал, служебные мелочи | sans | 11-12px | 300 | `.04em` | нет |

Главная мысль: **крупное - антиквой и обычными буквами, мелкое - гротеском, прописными и с широкой разрядкой.** Средних "жирных заголовков гротеском" нет.

---

## 4. Отступы, сетка, ширина

```css
:root{
  --pad:clamp(18px,4.2vw,64px);              /* боковой отступ страницы */
  --hair:1px solid var(--line);              /* стандартная тонкая линия */
  --st:env(safe-area-inset-top,0px);         /* вырез экрана сверху (iPhone) */
  --sb:env(safe-area-inset-bottom,0px);      /* полоска жестов снизу */
}
```

- Ширина содержимого: до **1240 px** (первый экран, раздел видео), до **1180 px** (разделы, сетка карточек), текст абзаца до 880 px, пояснение до 460 px.
- Шапка: `padding: 16px var(--pad)`, промежутки `clamp(14px, 2.4vw, 40px)`.
- Разделы: сверху `clamp(56px, 9vh, 110px)`, в тёмном разделе видео `clamp(80px, 14vh, 150px)`.
- Сетка карточек: `repeat(auto-fill, minmax(250px, 1fr))`, промежутки `26px 18px`; на телефоне 2 колонки, `18px 10px`.
- Сетка "все работы" на компьютере: 3 колонки, средняя опущена (`nth-child(3n+2){margin-top:clamp(40px,8vh,96px)}`) - ступенчатый ритм, как у журналов.
- Минимальная зона нажатия - **44 x 44 px** (кнопки-значки, полоски меню, стрелки).

---

## 5. Тонкие линии вместо иконок

Это главный узнаваемый приём. Везде, где обычно рисуют значок, у нас тонкая линия.

### Меню - две тонкие полоски

Вместо "трёх жирных полос" и шестерёнки - две линии по 1 px. При наведении они укорачиваются.

```html
<button class="burger" aria-label="Меню" aria-expanded="false"><i></i></button>
```
```css
.burger{width:44px;height:44px;display:grid;place-items:center;background:none;border:0;color:inherit;cursor:pointer;margin-right:-10px}
.burger i{display:block;width:24px;height:9px;border-top:1px solid currentColor;border-bottom:1px solid currentColor;
  transition:width .4s cubic-bezier(.22,1,.36,1)}
@media (hover:hover){.burger:hover i{width:18px}}
```

### Закрыть - тонкая длинная стрелка вправо

Меню выезжает справа, поэтому закрывается стрелкой "обратно вправо". Толщина линии 1.

```html
<svg viewBox="0 0 40 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
  <path d="M3 12h33M29 5.5L36 12l-7 6.5"/></svg>
```
```css
.close{width:52px;height:44px;opacity:.85;transition:opacity .3s,transform .4s cubic-bezier(.2,.8,.2,1)}
.close svg{width:36px;height:22px}
@media (hover:hover){.close:hover{opacity:1;transform:translate3d(4px,0,0)}}
```

Обычный крестик (где он нужен) - тоже тонкий: `stroke-width="1.3"`, `M5 5l14 14M19 5L5 19`.

### Ссылка "линия + слово"

Короткая горизонтальная черта перед словом, при наведении черта удлиняется (приём сайтов Gruppo Euromobil).

```css
.ln{display:inline-flex;align-items:center;gap:14px;min-height:44px;padding:0;border:0;background:none;color:inherit;
  font:500 11.5px/1 var(--sans);letter-spacing:.22em;text-transform:uppercase;text-decoration:none;cursor:pointer;white-space:nowrap}
.ln::before{content:"";flex:none;width:34px;height:1px;background:currentColor;opacity:.7;transform-origin:0 50%;
  transition:transform .6s var(--ease),opacity .3s}
@media (hover:hover){.ln:hover::before{transform:scaleX(1.7);opacity:1}}
```

### Подчёркивание, которое "дорисовывается"

У пунктов и вкладок при наведении снизу слева направо вырастает линия 1 px:

```css
.item span{position:relative}
.item span::after{content:"";position:absolute;left:0;right:0;bottom:.08em;height:1px;background:currentColor;
  transform:scaleX(0);transform-origin:0 50%;transition:transform .6s var(--ease)}
@media (hover:hover){.item:hover span::after{transform:scaleX(1)}}
```

У названий карточек вместо этого - обычное тонкое подчёркивание при наведении: `text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:5px`.

### Линии-обрамления у подписей

Подпись под названием на заставке обрамлена двумя чертами по 28 px: `── ПОДПИСЬ ──`. Надзаголовок раздела - черта 30 px слева.

```css
.sub{display:flex;align-items:center;justify-content:center;gap:16px;font-weight:500;font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--muted)}
.sub::before,.sub::after{content:"";width:28px;height:1px;background:currentColor;opacity:.6}
```

### Значки (где без них никак)

Мессенджеры, телефон, "на весь экран", "описание": только контур, `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, толщина **1.4-1.6** (на кнопках 1.5), `stroke-linecap="round"`, `stroke-linejoin="round"`. Размер на экране 17-20 px. Никаких цветных логотипов мессенджеров - значок того же цвета, что текст.

### Знак ожидания

Пока страница грузится - не крутилка, а тонкая линия 120 x 1 px посередине экрана, по которой пробегает светлый блик:

```css
html.wait body::after{content:"";position:fixed;left:50%;top:50%;width:120px;height:1px;margin-left:-60px;z-index:50;pointer-events:none;
  background:linear-gradient(90deg,transparent,currentColor,transparent) no-repeat 0 0/40% 100%,rgba(128,128,128,.25);color:#F1EEE8;
  opacity:0;animation:load 1.2s ease-in-out .35s infinite,appear .4s ease .35s forwards}
@keyframes load{from{background-position:-60% 0,0 0}to{background-position:160% 0,0 0}}
@keyframes appear{from{opacity:0}to{opacity:1}}
```

---

## 6. Меню: полоса справа налево, слова тонким шрифтом по очереди

Как это выглядит: нажали две полоски справа вверху - справа выезжает тёмная полупрозрачная полоса на полэкрана. Содержимое страницы под ней плавно исчезает, а видео-фон остаётся виден и продолжает идти. Вверху меню - знак и название, справа тонкая стрелка "закрыть". Ниже сверху вниз, одна за другой, "выкатываются" строки разделов: прописные, тонкий шрифт, широкая разрядка, между строками тонкие линии. Последними появляются контакты - ряд колонок со значками, разделённых вертикальными линиями. Нажатие по видео слева от меню, клавиша Esc или стрелка закрывают меню, полоса уезжает обратно вправо.

### Точные значения

| Что | Значение |
|---|---|
| Ширина | `50vw`, на телефоне до 520 px - `62vw`, не меньше `min(250px, 100vw)` |
| Подложка | `rgba(12,12,11,.74)`, без размытия (`backdrop-filter` выключен ради плавности на телефоне); на слабом телефоне `rgba(12,12,11,.9)` |
| Левый край | `border-left: 1px solid rgba(238,233,225,.1)` |
| Выезд | `transform: translate3d(100%,0,0)` -> `none`, **0.8 с**, `cubic-bezier(.2,.8,.2,1)` |
| Уезд | **0.7 с**, `cubic-bezier(.65,0,.25,1)` |
| Страница под меню | `opacity: 0` за 0.45 с (видео-фон не трогаем) |
| Пункты | Jost 300, `clamp(11px,1.05vw,13px)`, `letter-spacing:.34em`, прописные, отступ `clamp(15px,2.2vh,20px) 0`, линия снизу `1px rgba(238,233,225,.16)` (и сверху у первого) |
| Появление пунктов | из `translateY(-16px)` и прозрачности; opacity 0.6 с, transform 0.8 с `cubic-bezier(.2,.8,.2,1)`; задержка **0.45 с + 0.13 с x номер** |
| Контакты | сетка из N равных колонок, высота 62 px, значок 17 px, подпись 8.5px `.12em` прописными, вертикальные линии `rgba(238,233,225,.16)`; появляются после пунктов: задержка **1.05 с + 0.1 с x номер** |
| Порядок контактов | WhatsApp, ВКонтакте, Позвонить, Telegram, Max (пустые не показываются) |
| Отступы внутри | `clamp(16px,5vh,56px) clamp(18px,3vw,40px)` + safe-area снизу |

### Код (упрощённо, готово к переносу)

```html
<button class="burger" id="mOpen" aria-label="Меню" aria-expanded="false"><i></i></button>

<div class="mshade" id="mShade" aria-hidden="true"></div>
<div class="menu" id="menu" role="dialog" aria-modal="true" aria-label="Меню" inert>
  <div class="mtop">
    <div class="brand"><b>Название</b></div>
    <button class="close" id="mClose" aria-label="Закрыть меню"><!-- стрелка из раздела 5 --></button>
  </div>
  <div class="mbody">
    <nav class="mnav">
      <button style="--i:0"><span>Работы</span></button>
      <button style="--i:1"><span>Видео</span></button>
      <button style="--i:2"><span>Отзывы</span></button>
      <button style="--i:3"><span>О мастере</span></button>
    </nav>
    <div class="mside" style="--n:3">
      <a class="mc" style="--i:0" href="#"><svg>...</svg>WhatsApp</a>
      <a class="mc" style="--i:1" href="#"><svg>...</svg>ВКонтакте</a>
      <a class="mc" style="--i:2" href="tel:+70000000000"><svg>...</svg>Позвонить</a>
    </div>
  </div>
</div>
```

```css
.menu{position:fixed;top:0;bottom:0;right:0;z-index:80;width:50vw;min-width:min(250px,100vw);display:flex;flex-direction:column;
  color:#EEE9E1;background:rgba(12,12,11,.74);border-left:1px solid rgba(238,233,225,.1);
  transform:translate3d(100%,0,0);visibility:hidden;
  transition:transform .7s cubic-bezier(.65,0,.25,1),visibility 0s linear .7s}
.menu.on{transform:none;visibility:visible;transition:transform .8s cubic-bezier(.2,.8,.2,1)}
@media (max-width:520px){.menu{width:62vw}}
.mtop{display:flex;align-items:center;gap:16px;padding:calc(16px + var(--st)) clamp(18px,3vw,40px) 16px}
.mtop .brand{flex:1;min-width:0}
.mbody{flex:1;overflow-y:auto;padding:clamp(16px,5vh,56px) clamp(18px,3vw,40px) calc(26px + var(--sb))}
.mnav{display:flex;flex-direction:column}
.mnav button{font:300 clamp(11px,1.05vw,13px)/1 var(--sans);letter-spacing:.34em;text-transform:uppercase;text-align:left;
  width:100%;padding:clamp(15px,2.2vh,20px) 0;background:none;border:0;color:inherit;cursor:pointer;
  border-bottom:1px solid rgba(238,233,225,.16);
  opacity:0;transform:translate3d(0,-16px,0);transition:opacity .35s ease,transform .45s ease}
.mnav button:first-child{border-top:1px solid rgba(238,233,225,.16)}
.menu.on .mnav button{opacity:1;transform:none;transition:opacity .6s ease,transform .8s cubic-bezier(.2,.8,.2,1);
  transition-delay:calc(.45s + var(--i) * .13s)}
.mside{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));margin-top:clamp(22px,4vh,40px)}
.mc{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:62px;padding:4px 2px;
  border-left:1px solid rgba(238,233,225,.16);color:rgba(238,233,225,.88);text-decoration:none;
  font-size:8.5px;font-weight:400;letter-spacing:.12em;text-transform:uppercase;
  opacity:0;transform:translate3d(0,-10px,0);transition:opacity .3s ease,transform .4s ease}
.mc:first-child{border-left:0}
.mc svg{width:17px;height:17px}
.menu.on .mc{opacity:1;transform:none;transition:opacity .6s ease,transform .8s cubic-bezier(.2,.8,.2,1);
  transition-delay:calc(1.05s + var(--i) * .1s)}
@media (hover:hover){.mnav button:hover,.mc:hover{color:#fff}}
/* нажатие мимо меню (по видео слева) закрывает его */
.mshade{position:fixed;inset:0;z-index:79;display:none}
html.mopen .mshade{display:block}
/* страница под меню прячется, видео-фон остаётся */
.page>*:not(.video-bg){transition:opacity .45s ease}
html.mopen .page>*:not(.video-bg){opacity:0}
@media (prefers-reduced-motion:reduce){.menu,.mnav button,.mc{transition:none!important}}
```

```js
var menu = document.getElementById("menu"), open = document.getElementById("mOpen"), from = null;
function openMenu(){ from = document.activeElement; menu.inert = false; menu.classList.add("on");
  open.setAttribute("aria-expanded","true"); document.documentElement.classList.add("mopen");
  setTimeout(function(){ document.getElementById("mClose").focus({preventScroll:true}); }, 60); }
function closeMenu(){ menu.classList.remove("on"); menu.inert = true;
  open.setAttribute("aria-expanded","false"); document.documentElement.classList.remove("mopen");
  if (from && from.focus) from.focus({preventScroll:true}); }
open.onclick = openMenu;
document.getElementById("mClose").onclick = closeMenu;
document.getElementById("mShade").onclick = closeMenu;
addEventListener("keydown", function(e){ if (e.key === "Escape" && menu.classList.contains("on")) closeMenu(); });
```

Когда пункт меню ведёт в раздел, сначала закрываем меню, а через 0.38 с открываем раздел - так движения не накладываются.

---

## 7. Кнопки

Все кнопки прямоугольные, без скруглений и теней, шрифт мелкий прописными. При наведении кнопка не "подпрыгивает" (`transform: none`), меняется только рамка или заливка.

| Вид | Как выглядит | Код |
|---|---|---|
| Главная | светлая заливка, тёмный текст | `background:var(--ink);color:var(--bg)`; наведение - `opacity:.86` |
| Главная на служебных экранах | светлая рамка, при наведении заливается | `border:1px solid var(--kr-ink)`; hover `background:var(--kr-ink);color:var(--kr-bg)` |
| Обычная (тихая) | тонкая рамка 35% цвета текста | `border:1px solid color-mix(in srgb,var(--ink) 35%,transparent)`; hover - рамка на 100% |
| Действие на экране работы ("Обсудить такую же") | рамка `rgba(241,238,232,.5)`, без заливки | hover: `background:rgba(241,238,232,.08);border-color:rgba(241,238,232,.85)` |
| Текстовая | "линия + слово" (раздел 5) | |
| Кнопка-значок поверх фото | круг 44 px | `border-radius:50%;border:1px solid rgba(241,238,232,.3);background:rgba(12,12,11,.45)` |
| Кнопка мессенджера в окне "Написать" | квадратная плитка 68 px, значок 19 px над подписью 10.5px `.14em` | первая (WhatsApp) - светлая заливка, остальные - рамка `rgba(241,238,232,.32)` |

Общие размеры:

```css
.btn{display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:48px;padding:0 26px;
  border-radius:0;font-family:var(--sans);font-weight:500;font-size:11.5px;letter-spacing:.2em;text-transform:uppercase;
  transition:border-color .3s var(--ease),background-color .3s var(--ease),color .3s var(--ease),opacity .2s}
.btn svg{width:17px;height:17px}
.btn:focus-visible{outline:1px solid currentColor;outline-offset:4px}
.btn:disabled{opacity:.35;cursor:default}
```

На служебных экранах высота 46 px, отступы `0 22px`, шрифт 11px.

Особая кнопка входа ("Войти") - вообще без рамки: только текст 11.5px с разрядкой `.34em` и две тонкие завитушки в противоположных углах, которые "подрисовываются" штрихом при появлении. Рамку и обводку фокуса у неё убрали по просьбе заказчика (на компьютере появлялся прямоугольник). Для доступности при фокусе с клавиатуры - тонкое подчёркивание.

---

## 8. Карточки, фото, поля ввода

### Карточки с фото

- Без рамки, без тени, без скругления: `background:transparent; box-shadow:none`.
- Фото 4:3 (плитка) или 4:5 (журнальная сетка), `object-fit: cover`, подложка пока грузится `#1B1A19`.
- Подпись **под** фото, а не поверх: антиква `clamp(17px,1.5vw,21px)`, отступ сверху 12-16 px, до 3 строк. Над ней может быть мелкая подпись прописными (10px, `.22em`, цвет `--muted`).
- Наведение: подпись подчёркивается тонкой линией; фото не увеличивается, максимум становится чуть прозрачнее (`opacity:.86`).
- Появление при прокрутке: фото открывается шторкой снизу вверх и чуть "успокаивается" из увеличения:

```css
.card img{transition:clip-path 1.2s var(--swift),transform 1.6s var(--ease),opacity .4s}
.card:not(.in) img{clip-path:inset(100% 0 0 0);transform:scale(1.1)}
.card .cap{transition:opacity .8s var(--ease) .25s,transform .9s var(--ease) .25s}
.card:not(.in) .cap{opacity:0;transform:translateY(14px)}
```
Класс `.in` ставится через `IntersectionObserver`, когда карточка доходит до экрана.

### Служебная карточка (формы, настройки, дашборд)

```css
.card-box{background:#1C1B1A;border:1px solid #34322F;padding:clamp(16px,2.6vw,26px)}
```

### Блоки "цифра + подпись" (хорошо подходит дашборду)

Линия сверху, крупная цифра антиквой, подпись мелко прописными:

```css
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}
.stats div{border-top:1px solid var(--line);padding:18px 24px 0 0;font-size:11px;letter-spacing:.18em;text-transform:uppercase}
.stats b{display:block;font-family:var(--serif);font-weight:400;font-size:clamp(40px,5vw,64px);line-height:1;margin-bottom:10px;
  letter-spacing:0;text-transform:none}
```

Списки "заголовок + пояснение" - так же: линия сверху `1px var(--line)`, заголовок 15px вес 500, пояснение 14.5px, lh 1.6.

### Поля ввода

Два вида:

- **Одно главное поле** (код, пин): только линия снизу, крупные разреженные символы:
  `border:0; border-bottom:1px solid #4A4743; font-size:24px; font-weight:300; letter-spacing:.4em; text-align:center; background:transparent`. В фокусе линия становится цвета текста.
- **Обычные поля форм**: `min-height:46px; padding:10px 12px; border:1px solid #34322F; border-radius:0; background:#181817; font-size:16px; font-weight:300`. В фокусе рамка цвета текста. Подсказка цветом `#77726B`. Размер шрифта 16px обязателен - иначе iPhone приближает страницу при вводе.
- Выпадающий список - своя тонкая стрелка из двух градиентов, без системной.
- Галочки и ползунки: `accent-color: var(--ink)` (светлые, не синие).

---

## 9. Шапка, заставка, название

- **Шапка** поверх видео сначала полностью прозрачная. Подложка `rgba(15,15,14,.9)` и линия снизу `rgba(241,238,232,.12)` проявляются постепенно за первые **220 px** прокрутки (прозрачность считается от прокрутки, а не включается рывком).
- Слева - знак (34 px) и название антиквой; справа - кнопка "Написать" (тонкая рамка, на телефоне скрыта) и две полоски меню. Больше ничего.
- Долгое нажатие на знак - скрытый вход для владельца (клиент этого не видит). Хороший приём для дашбордов: служебный вход не занимает место.
- **Название светится**: раз в 9 секунд буквы мягко подсвечиваются все разом и гаснут. Бегущую полосу блеска пробовали - заказчик попросил без неё. Сделано копией текста поверх, у которой меняется только прозрачность (дёшево для телефона):

```html
<b class="name" data-t="Название">Название</b>
```
```css
.name{position:relative;color:#F6F2EA}
.name::after{content:attr(data-t);position:absolute;inset:0;color:#fff;
  text-shadow:0 0 12px rgba(255,244,226,.7),0 0 3px rgba(255,255,255,.8);opacity:0;pointer-events:none;
  animation:lit 9s ease-in-out 2s infinite}
@keyframes lit{0%{opacity:0}7%{opacity:.85}18%,100%{opacity:0}}
```

- **Заставка** (первый экран до входа): тёмный фон с едва заметными звёздами и сиреневой туманностью, знак проявляется с увеличения, название вспыхивает один раз мягким светом, ниже проявляется подпись в обрамлении тонких черт, последней - кнопка входа. Уход заставки - шторкой вверх: `clip-path: inset(0 0 100% 0)` за 1.25 с `var(--swift)`.

---

## 10. Движение: кривые, длительности, порядок

### Кривые

```css
:root{
  --ease:cubic-bezier(.22,1,.36,1);   /* основная: быстро стартует, долго мягко доходит */
  --swift:cubic-bezier(.76,0,.24,1);  /* шторки и большие плоскости: разгон и торможение */
  --soft:cubic-bezier(.33,0,.15,1);
}
/* меню: выезд cubic-bezier(.2,.8,.2,1), уезд cubic-bezier(.65,0,.25,1) */
/* слова заголовка: cubic-bezier(.2,.75,.2,1) */
```

### Длительности

| Что | Длительность |
|---|---|
| Наведение (рамка, цвет, прозрачность) | 0.2-0.3 с |
| Удлинение линии у ссылки, подчёркивание | 0.6 с `--ease` |
| Смена экрана (проявление) | 0.6 с `--ease` |
| Раздел на весь экран (шторка сверху вниз) | 0.85 с `--swift`, содержимое следом 0.9 с с задержкой 0.35 с |
| Меню | 0.8 с выезд / 0.7 с уезд, пункты 0.6-0.8 с с шагом 0.13 с |
| Проявление фото шторкой | 1.2 с `--swift` (+ уменьшение 1.6 с `--ease`) |
| Проявление первого экрана после загрузки | 0.9 с |
| Появление раздела при прокрутке | 1-1.1 с `--ease`, сдвиг снизу 18 px |
| Видео-фон: кадр / видео проявляются | 1.3 с / 1.8 с |
| Медленные фоны (смена фото, свет) | 12-40 с, по кругу |

### Порядок появления первого экрана

1. Пока грузятся картинки и шрифты - только линия-ожидание (`html.wait`), все анимации стоят на первом кадре.
2. Всё загрузилось (или прошло 3.5 с) - два кадра на раскладку, затем снимаем паузу, и анимации идут с начала.
3. Надзаголовок "печатается" по буквам: каждая буква появляется сразу, без промежуточных кадров, шаг **0.045 с**, начало через 0.35 с.
4. Слова заголовка поднимаются из-под маски по одному: 1.3 с, шаг **0.18 с**, начало через 1.1 с.
5. Пояснение проявляется следом (1.4 с, задержка 2.4 с).
6. Видео-фон запускается только после того, как вход закончился (см. раздел 12).

```css
.word{display:inline-block;overflow:hidden;vertical-align:top;padding:0 .02em .12em;margin-bottom:-.12em}
.word>span{display:inline-block;animation:wd 1.3s cubic-bezier(.2,.75,.2,1) both;animation-delay:calc(1.1s + var(--c) * .18s)}
@keyframes wd{from{transform:translate3d(0,100%,0);opacity:0}55%{opacity:1}to{transform:none;opacity:1}}
.ch{animation:ch .01s steps(1,end) both;animation-delay:calc(.35s + var(--c) * .045s)}
@keyframes ch{from{opacity:0}to{opacity:1}}
```

### Правила плавности (выстраданы на витрине)

- Анимировать только `transform` и `opacity`. `clip-path` - для шторок.
- **Не анимировать** `letter-spacing` (пересчёт раскладки каждый кадр), `filter: blur()` (перерисовка), `background-position` для блеска - всё это давало рывки на телефоне и было убрано.
- `backdrop-filter` (размытие под меню) выключен: без него меню идёт плавно.
- Ничего не стартует, пока не загружено. Тяжёлое (видео, декодер) не запускается во время анимации входа.
- Бесконечные анимации останавливаются, когда их не видно (другой экран, вкладка свёрнута).

---

## 11. Качество под устройство

На html ставится уровень `data-q`: **2** - всё, **1** - без постоянного движения фона, **0** - без анимаций входа и движения (вид тот же, всё появляется мягким проявлением).

```js
var mqR = matchMedia("(prefers-reduced-motion: reduce)"), cn = navigator.connection || {};
var Q = (function () {
  var f = (/[?&]kach=(\w+)/.exec(location.search) || [])[1];   // ?kach=lite|max - для проверки
  if (f === "max") return 2; if (f === "lite") return 0;
  if (mqR.matches || cn.saveData) return 0;
  var c = navigator.hardwareConcurrency || 4, m = navigator.deviceMemory || 4;
  if (m <= 2 || c <= 2) return 0;
  if (m <= 3 || c <= 4) return 1;
  try { var s = sessionStorage.getItem("q"); if (s) return Math.min(2, +s); } catch (e) {}
  return 2;
})();
document.documentElement.setAttribute("data-q", Q);
```

Дальше во время входа меряются кадры: если больше 30% кадров дольше 34 мс (после 40 кадров), уровень снижается на один и запоминается до конца сеанса.

В CSS у каждой анимации есть две "заглушки":

```css
html[data-q="0"] .something{animation:none}
@media (prefers-reduced-motion:reduce){ .something{animation:none} }
```

На уровне 0 меню получает плотную подложку `.9` вместо полупрозрачной, фоны из фото не двигаются (виден первый кадр), блики на названии выключены.

---

## 12. Видео-фон (как сделан на витрине и как применить у себя)

### Что это

На первом экране за заголовком тихо крутится короткое видео интерьеров, без звука, по кругу. Поверх - тёмная вуаль, чтобы текст читался. Видео занимает ровно первый экран и листается вместе со страницей, низ плавно уходит в фон страницы. Ниже идут обычные тёмные разделы.

### Какие кадры брать

Из отзывов заказчика:
- **Нравятся кадры с подсветкой**: тёмная кухня с подсветкой фартука, стена ТВ с подсветкой, ванная с подсвеченным зеркалом, светлая кухня общим планом.
- **Не брать** крупные планы деталей (на телефоне выглядят как непонятное пятно), кадры с бутылками, коробками и мелочами на столе, белые интерьеры без подсветки.
- Начало ролика всегда одинаковое и красивое (первый кадр = картинка-заставка).
- Смены между кусками мягкие (наплыв), конец перетекает в начало без скачка.
- Движение медленное: исходники замедлены в 1.25 раза.

### Файлы (как на витрине)

| | Телефон | Компьютер |
|---|---|---|
| Видео | `fon-t.mp4`, 540 x 960 (9:16) | `fon-w.mp4`, 1280 x 720 (16:9) |
| Длина | 8 с | 12 с |
| Размер | ~400 КБ | ~950 КБ |
| Кодек | H.264 High, yuv420p, 24 к/с, **без звуковой дорожки**, `moov` в начале файла | то же |
| Картинка-заставка | `fon-t-kadr.jpg` (первый кадр) | `fon-w-kadr.jpg` |

Пример сборки (ffmpeg): нарезать куски по ~5 с, склеить с наплывом 0.8 с, замедлить, убрать звук:

```bash
# замедлить в 1.25 раза и плавно дорисовать кадры
ffmpeg -i kusok.mp4 -vf "setpts=1.25*PTS,minterpolate=fps=24" -an k1.mp4
# склеить два куска наплывом (offset = длина первого минус 0.8 с)
ffmpeg -i k1.mp4 -i k2.mp4 -filter_complex "[0][1]xfade=transition=fade:duration=0.8:offset=4.2" -an k12.mp4
# итог для телефона: 540x960, H.264, без звука, быстрый старт
ffmpeg -i k12.mp4 -vf "scale=540:960:force_original_aspect_ratio=increase,crop=540:960" \
  -c:v libx264 -profile:v high -pix_fmt yuv420p -r 24 -crf 26 -an -movflags +faststart fon-t.mp4
# картинка-заставка = первый кадр
ffmpeg -i fon-t.mp4 -frames:v 1 -q:v 3 fon-t-kadr.jpg
```

### Разметка и стили

```html
<div class="page">                        <!-- прокручиваемая страница -->
  <div class="video-bg" aria-hidden="true">
    <div class="vbg"></div>               <!-- сюда кладётся картинка-заставка и потом <video> -->
    <i class="veil"></i>                  <!-- тёмная вуаль -->
    <i class="calm"></i>                  <!-- темнеет при прокрутке -->
  </div>
  <header>...</header>
  <section class="hero">...</section>
  ...
</div>
```

```css
.video-bg{position:absolute;left:0;right:0;top:0;height:100vh;height:100lvh;z-index:0;overflow:hidden;pointer-events:none;background:#0F0F0E}
.vbg{position:absolute;top:0;left:0;width:100%;height:100vh;height:100lvh;background:#141413 center/cover no-repeat;
  opacity:0;transition:opacity 1.3s var(--ease)}         /* заставка проявляется, когда загружена */
.vbg.rdy{opacity:1}
.vbg video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.8s var(--ease)}
.video-bg.vid video{opacity:1}                            /* видео проявляется поверх заставки, когда реально пошло */
.vbg::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:34%;z-index:1;pointer-events:none;
  background:linear-gradient(180deg,rgba(15,15,14,0),#0F0F0E)}   /* низ уходит в фон страницы */
.veil{position:absolute;inset:0;background:linear-gradient(180deg,
  rgba(10,10,9,.66) 0, rgba(10,10,9,.3) 22%, rgba(10,10,9,.34) 55%, rgba(13,13,12,.72) 82%, #0F0F0E 100%)}
.calm{position:absolute;inset:0;background:#0F0F0E;opacity:0;pointer-events:none}
header,.hero,section{position:relative;z-index:1}
html,body{background:#0F0F0E;overscroll-behavior:none}  /* при протягивании пальцем под страницей тот же тёмный цвет */
@media (prefers-reduced-motion:reduce){.vbg{transition:none}}
```

Вуаль: сверху темнее (`.66`) - под шапкой и заголовком, в середине светлее (`.3`-`.34`) - там видно интерьер, к низу снова темнеет до цвета страницы. Текст поверх видео - `rgba(241,238,232,.75)`-`.78`, заголовки - `#F1EEE8`.

### Логика запуска (по шагам)

1. **Выбор файла по форме экрана**: если высота больше ширины x 1.05 - телефонный ролик и кадр, иначе - компьютерный.
2. **Сразу** ставится картинка-заставка как фон `.vbg` и попадает в список предзагрузки. Когда страница готова - класс `rdy`, заставка мягко проявляется. Пустого чёрного экрана и "выскакивания" нет.
3. **Видео не грузится сразу.** Через 1.6 с после готовности страницы создаётся `<video>`: так оно не отнимает сеть и процессор у картинок первого экрана.
4. **Видео не играет во время анимации входа.** Старт декодера во время появления давал рывки на телефоне, поэтому на витрине запуск откладывается до конца входа (5.6 с; на слабом уровне или с "уменьшить движение" - 0.6 с). До этого виден неподвижный первый кадр, и он совпадает с началом ролика - переход незаметен.
5. **Обязательные атрибуты** для автозапуска на телефонах: `muted`, `playsinline`, `loop`, плюс `poster` = тот же кадр.
6. Видео проявляется (класс `vid`, 1.8 с) только по событию `playing` - когда реально пошло.
7. **Встроенные браузеры мессенджеров** (WhatsApp, Telegram, ВК) иногда не дают играть самим. Если `play()` отказал - ждём первое касание или клик и пробуем ещё раз.
8. **Пауза, когда не видно**: вкладка свёрнута (`visibilitychange`), открыт другой экран или раздел поверх. Под меню видео продолжает идти (меню полупрозрачное, видео - часть его вида).
9. **Без видео** (включена экономия трафика или "уменьшить движение"): остаётся неподвижная картинка-заставка. Видео при этом даже не скачивается.
10. **Слабый телефон** (уровень 0) видео всё равно получает: его декодирует сам телефон, это дёшево. Раньше на слабом уровне видео выключали - на части айфонов фон стоял картинкой, это сочли хуже.
11. **Спокойнее при прокрутке**: чем ниже прокрутили к содержимому, тем темнее слой `.calm` (до 0.62) - фон не спорит с карточками. Меняется только прозрачность.

```js
var tall = innerHeight > innerWidth * 1.05;
var src  = tall ? "foto/fon-t.mp4"      : "foto/fon-w.mp4";
var kadr = tall ? "foto/fon-t-kadr.jpg" : "foto/fon-w-kadr.jpg";
var layer = document.querySelector(".video-bg"), bg = layer.querySelector(".vbg"), v = null, canPlay = false;
var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, saveData = (navigator.connection || {}).saveData;

bg.style.backgroundImage = 'url("' + kadr + '")';
whenPageReady(function () {                    // после предзагрузки картинок и шрифтов
  bg.classList.add("rdy");
  if (reduce || saveData) return;              // только картинка
  setTimeout(function () {
    v = document.createElement("video");
    v.muted = v.defaultMuted = v.loop = v.playsInline = true;
    v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    v.preload = "auto"; v.poster = kadr; v.src = src;
    v.addEventListener("playing", function () { layer.classList.add("vid"); }, { once: true });
    bg.appendChild(v);
    setTimeout(function () { canPlay = true; sync(); }, 4000); // ждём конца анимации входа (на витрине всего 5.6 с)
  }, 1600);
});
function sync() {
  if (!v || !canPlay) return;
  if (document.hidden) { v.pause(); return; }
  var p = v.play();
  if (p && p.catch) p.catch(function () {      // браузер мессенджера: запуск по первому касанию
    var f = function () { removeEventListener("touchend", f, true); removeEventListener("click", f, true); v.play().catch(function(){}); };
    addEventListener("touchend", f, true); addEventListener("click", f, true);
  });
}
document.addEventListener("visibilitychange", sync);

// фон спокойнее при прокрутке
var page = document.querySelector(".page"), calm = layer.querySelector(".calm"), t = 0;
page.addEventListener("scroll", function () {
  if (t) return; t = requestAnimationFrame(function () { t = 0;
    calm.style.opacity = (Math.min(1, page.scrollTop / (innerHeight * .45)) * .62).toFixed(3); });
}, { passive: true });
```

Особенность закрытой витрины (для обычного сайта не нужна): там файлы зашифрованы и отдаются через служебный работник, а Safari не играет видео без "кусочных" ответов. Поэтому витрина скачивает ролик целиком (`fetch` -> `arrayBuffer` -> `Blob` -> `URL.createObjectURL`) и играет из памяти. Тип (MP4 или WebM) определяется по первым байтам файла - мастер может загрузить своё видео, записанное на Android в WebM.

### Запасные варианты фона

- **Одно фото** вместо видео (мастер может выбрать в настройках) - неподвижно, с той же вуалью.
- **Нет ни видео, ни фото** - медленная смена 5 фото работ: каждое показывается 7 с, мягко проявляется и чуть "отъезжает" (с `scale(1.08)` до `1`), полный круг 35 с. На уровне 0 - только первое фото, без движения.

```css
.ks{position:absolute;inset:-3%;background:center/cover no-repeat;opacity:0;animation:ks 35s linear infinite;animation-delay:calc(var(--k) * 7s - 1s)}
@keyframes ks{0%{opacity:0;transform:scale(1.08)}4%{opacity:1}20%{opacity:1}25%{opacity:0;transform:scale(1)}100%{opacity:0;transform:scale(1)}}
```

### Второй, тихий фон ниже по странице

Тёмный раздел видео под первым экраном имеет свой фон: 1-3 очень тёмных фото работ (вуаль `.74`-`.9`), медленно сменяются раз в 12 с и чуть плывут, поверх едва заметное тёплое пятно света `rgba(233,214,184,.10)`, которое за 26 с переплывает слева направо. Фото этого фона **грузятся лениво** - только когда до раздела осталось ~60% экрана (`IntersectionObserver` с `rootMargin: "60% 0px"`). Верх и низ вуали совпадают с цветом страницы, поэтому швов между разделами не видно.

### Что пробовали и не взяли

- Видео, растянутое на высоту длинного блока: на экране получался крупный план одной детали. Теперь видео ровно в первый экран (`100lvh`).
- Видео "прилипшее" (`position: sticky`) при прокрутке: листание становилось медленнее. Видео листается вместе со страницей.
- Размытие под меню поверх видео: дёргалось на телефоне.

### Откат и замена

- Старые ролики хранятся отдельно. Откатить = положить старые файлы на место.
- Какой фон показывать, задаётся данными (`fon: { video, video_tel, kadr, kadr_tel }` или фото), а не кодом - владелец меняет фон сам, без программиста.
- Своё видео владельца: первые 20 с, без звука, до 1280 px по длинной стороне.

---

## 13. Телефон

- Делается в первую очередь под телефон: заказчик и клиенты смотрят в основном с телефона, часто из браузера внутри мессенджера.
- Точки перелома из кода: **900 px** (прячутся верхние вкладки и кнопка "Написать", разделы на весь экран), **760 px** (меню в одну колонку), **640 px** (2 колонки карточек, крупнее подписи), **600 px**, **520 px** (меню 62% ширины, название в шапке 15 px).
- Вырезы экрана: отступы сверху и снизу через `env(safe-area-inset-top/bottom)`, `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
- Высоты: `100svh` для содержимого первого экрана, `100lvh` для фона (фон не "прыгает", когда прячется адресная строка).
- Не пересчитывать раскладку при смене **высоты** окна - на телефоне она меняется при прокрутке (адресная строка), элементы "подпрыгивали" под пальцем. Пересчёт только при смене ширины.
- `overscroll-behavior: none` и тёмный фон у `html, body` - при протягивании нет белой полосы и "резинки".
- `-webkit-tap-highlight-color: transparent` - без синей вспышки при нажатии.
- Наведение только внутри `@media (hover:hover)` - на телефоне не "залипает".
- Поля ввода 16 px (без приближения на iPhone). Цвет строки браузера: `<meta name="theme-color" content="#0F0F0E">`.
- Описание на экране работы - выдвижная панель снизу с одной "ручкой" 44 x 4 px посередине, без кнопок "Подробнее/Свернуть".
- Подсказки (тосты) - тихая тёмная плашка `rgba(12,12,11,.72)` с рамкой `rgba(241,238,232,.18)`, текст 11.5px.

---

## 14. Как перенести на дашборд

- Фон `#121211`, карточки - либо без рамки с линией сверху (как блоки "цифра + подпись"), либо `#1C1B1A` с рамкой `#34322F`.
- Ключевые цифры - Playfair 400, крупно (`clamp(40px,5vw,64px)`); подписи к ним - Jost 500, 10.5-11px, прописные, `.18em`-`.24em`, цвет `#A6A198`.
- Графики: одна линия или столбцы цветом `#F1EEE8`, остальное оттенками серого (`#A6A198`, `#77726B`, `#4A4743`), сетка `#34322F` или ещё тише, без теней, без 3D, без заливок градиентом. Хорошо/плохо - `#9CC3A6` / `#E3A08F`.
- Навигация: две полоски меню справа, меню-полоса справа налево (раздел 6). Вкладки - мелкие прописные слова с тонким подчёркиванием активной.
- Цифры при показе можно плавно "дорастить" до значения (0.8-1.2 с, `--ease`).
- Таблицы: без вертикальных линий, строки разделены `1px #34322F`, заголовки столбцов - 10.5px прописные с разрядкой.
- Видео-фон в дашборде уместен только на входе или титульном экране; на рабочих экранах фон спокойный.

---

## 15. Чего не делать

- Скруглённые кнопки и карточки, тени, "пузыри".
- Цветные значки, логотипы мессенджеров в фирменных цветах, зелёные кнопки.
- Золото и яркий акцент (было в первом черновике, на витрине не прижилось).
- Шестерёнки, три жирные полосы, толстые значки.
- Жирные заголовки гротеском, крупный текст прописными.
- Подпрыгивание кнопок при наведении, пружинящие анимации, мигание.
- Бегущая полоса блеска по тексту (просили: подсвечивать все буквы разом).
- Рамка или обводка фокуса у главной кнопки входа.
- Размытие (`blur`, `backdrop-filter`) на больших площадях и в анимациях.
- Дубли кнопок: одно действие - одно место.
- "Детские" элементы: мультяшные деревья, листья, яркие иллюстрации.

---

## 16. Проверка перед показом

- Телефон (узкий, 375-390 px) и компьютер (1440 px), плюс браузер внутри мессенджера.
- Слабый телефон: открыть с `?kach=lite`, всё на месте и ничего не дёргается.
- "Уменьшить движение" в системе: всё видно сразу, без анимаций.
- Появление страницы без рывков: сначала линия-ожидание, потом мягкое проявление.
- Видео-фон: сначала заставка, потом видео без чёрной вспышки; при сворачивании вкладки пауза; при экономии трафика - только картинка.
- На экране одна главная кнопка, из любого места понятно, как вернуться.
- Все нажимаемые места не меньше 44 px.

---

## Чем отличается от первого черновика (`design-brief-minimalizm.md`)

| Было в черновике | Утверждено на витрине |
|---|---|
| Акцент - беж/латунь/приглушённое золото | Акцент - светлая слоновая кость `#E9E3D8`/`#F1EEE8`, золота нет |
| Карточки со скруглением 12-20 px, мягкая тень | Прямые углы, без теней, подпись под фото |
| Кнопки - рамка или подчёркивание, главная с заливкой акцентом | Так и осталось, но главная - светлая, все кнопки прямоугольные, шрифт 11-11.5px `.2em` |
| Тонкие линейные иконки | Ещё строже: меню - две линии, закрыть - стрелка, ссылки "линия + слово" |
| Меню не описано | Полоса справа налево на полэкрана, пункты тонким шрифтом по очереди, видео видно |
| Видео-фон не описан | Отдельный раздел 12 |
| Анимации 300-700 мс | Шире: 0.3 с для наведения, до 1.3-1.8 с для фона и шторок; только transform/opacity |

## Где это в наборе

- `css/vitrina.css` - переменные, база, все элементы (кнопки, линии, шапка, меню, видео-фон, карточки, поля, окна).
- `css/temy.css` - шесть цветовых тем: Кино (утверждённая), Бумага, Графит, Линия, Вечер, Утро.
- `css/shrifty.css` и `fonts/` - восемь пар шрифтов, все с кириллицей, лицензия OFL.
- `css/dvizhenie.css` - появление, шторки, заставка, кольца загрузки, качество под устройство.
- `js/vitrina.js` - поведение: качество, ожидание загрузки, заставка, меню, видео-фон, появление, цифры, окна, просмотр фото, значки.
- `shablony/` - лендинг, галерея, дашборд, служебные экраны.
