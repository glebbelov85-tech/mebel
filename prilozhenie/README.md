# Мебельщик - приложение из инструментов сайта

Отдельный продукт для мастера-мебельщика: главная, калькулятор с замером голосом, конфигуратор, КП и договор,
карта раскроя, учёт заказов, блокнот мастера. Витрины, отзывы и прочее служебное сайта сюда не входят.

- **Android (RuStore, бесплатно):** "Мебельщик", пакет `ru.naumov.mebelshik`, Capacitor 8.
- **Windows (продажа на Наумов.soft):** "Мебельщик Pro", Electron, установщик NSIS. 14 дней полностью, потом 20 минут за запуск; ключ Pro снимает ограничение.

## Как устроено

```
build_app.py      собирает www/android и www/windows из готового сайта (корень репозитория):
                  копирует только инструменты мастера, кладёт библиотеки внутрь (без интернета),
                  убирает надписи сайта и вставляет app/app.js. Каждая правка проверяется - если сайт
                  изменился и правка не нашла свой текст, сборка падает с понятной ошибкой.
app/app.js        мост к устройству. Android: распознавание речи и голос телефона вместо Web Speech,
                  скачивание -> папка Загрузки/Мебельщик + "Отправить", внешние ссылки в приложениях.
                  Windows: пробный период, окно ключа, подписи без голоса.
android/          проект Capacitor; свой плагин MebelPlugin.java (речь, синтез речи, Загрузки, ссылки).
windows/          Electron: main.js (окно, адрес app://mebelshik/, меню), license.js (пробный период,
                  проверка ключа Ed25519 по открытому ключу), installer.nsi (установщик).
ikonka/           знак программы (znak.svg) и render.js -> все иконки Android, Windows, 512 для магазина.
magazin/          скриншоты, тексты для RuStore и сайта.
test/             smoke.js (все страницы без интернета), android_bridge.js (мост Android на подмене),
                  electron_test.js (настоящий Electron: пробный период, ключ, окончание), screenshots.js.
```

## Сборка

Сначала собрать сайт как обычно (`python3 site/build.py .`), потом здесь:

```
npm install
python3 build_app.py android && python3 build_app.py windows

# Android: подписанные APK и AAB (ключ подписи - секрет, его нет в репозитории)
npx cap sync android
cd android && MEBELSHIK_KEYSTORE_PROPS=/путь/к/keystore.properties ./gradlew assembleRelease bundleRelease

# Windows: установщик dist/Mebelshik-Pro-Setup-<версия>.exe (на Linux нужен makensis из пакета nsis)
cd windows && npm install && npm run dist
```

Проверки: `node test/smoke.js www/android`, `node test/android_bridge.js`, `xvfb-run node test/electron_test.js`.

Версия: `version` в package.json (здесь и в windows/), для Android ещё `versionCode`/`versionName` в android/app/build.gradle.

## Секреты - НЕ в репозитории

Ключ подписи Android (`.p12` + пароль) и закрытый ключ генератора ключей Pro хранятся только у владельца
(папка проекта mebelshik-secret и его компьютер). Потеря ключа подписи = нельзя обновить приложение в RuStore.
В программе есть только открытый ключ (`windows/license.js`), по нему ключи проверяются, но не создаются.

Формат ключа Pro: `MEB1-` + base32 (без 0/O/1/I) от `длина | "MEB1|номер|ГГГГММДД|имя" | подпись Ed25519`.
