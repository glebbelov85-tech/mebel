; Установщик "Мебельщик Pro" для Windows (собирается на Linux: makensis installer.nsi).
; Ставится для текущего пользователя, права администратора не нужны (как у большинства программ на Electron).
Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma
!include "MUI2.nsh"
!include "FileFunc.nsh"

!define NAME "Мебельщик Pro"
!define EXE "Mebelshik.exe"
!define REGKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\ru.naumov.mebelshik.pro"
!searchparse /file package.json '"version": "' VERSION '"'

Name "${NAME}"
OutFile "dist\Mebelshik-Pro-Setup-${VERSION}.exe"
InstallDir "$LOCALAPPDATA\Programs\Mebelshik Pro"
InstallDirRegKey HKCU "Software\Naumov.soft\Mebelshik Pro" "InstallDir"
RequestExecutionLevel user
BrandingText "Наумов.soft"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1049 "ProductName" "${NAME}"
VIAddVersionKey /LANG=1049 "CompanyName" "Наумов.soft"
VIAddVersionKey /LANG=1049 "FileDescription" "Установка ${NAME}"
VIAddVersionKey /LANG=1049 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1049 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1049 "LegalCopyright" "© 2026 Наумов.soft"

!define MUI_ICON "build\icon.ico"
!define MUI_UNICON "build\icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Установка программы ${NAME}"
!define MUI_WELCOMEPAGE_TEXT "Замер, расчёт мебели, КП и договор, карта раскроя и учёт заказов.$\r$\n$\r$\nПервые 14 дней программа работает полностью без ключа.$\r$\n$\r$\nНажмите $\"Далее$\"."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Запустить ${NAME}"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_LICENSE "build\license.txt"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"

Function .onInit
  ; программа запущена - просим закрыть, иначе файлы не заменятся
  FindWindow $0 "" "${NAME}"
  StrCmp $0 0 +3
    MessageBox MB_OK|MB_ICONEXCLAMATION "Закройте программу ${NAME} и запустите установку ещё раз."
    Abort
FunctionEnd

Section "Программа" SecMain
  SetOutPath "$INSTDIR"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  File /r "dist\win-unpacked\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortCut "$DESKTOP\${NAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  CreateShortCut "$SMPROGRAMS\${NAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  WriteRegStr HKCU "Software\Naumov.soft\Mebelshik Pro" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${REGKEY}" "DisplayName" "${NAME}"
  WriteRegStr HKCU "${REGKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${REGKEY}" "Publisher" "Наумов.soft"
  WriteRegStr HKCU "${REGKEY}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKCU "${REGKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${REGKEY}" "UninstallString" "$\"$INSTDIR\Uninstall.exe$\""
  WriteRegStr HKCU "${REGKEY}" "HelpLink" "mailto:g_belov85@mail.ru"
  WriteRegDWORD HKCU "${REGKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${REGKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${REGKEY}" "EstimatedSize" $0
SectionEnd

Section "Uninstall"
  ; данные мастера (заказы, цены, ключ) лежат отдельно в AppData и при удалении НЕ стираются
  Delete "$DESKTOP\${NAME}.lnk"
  Delete "$SMPROGRAMS\${NAME}.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${REGKEY}"
  DeleteRegKey HKCU "Software\Naumov.soft\Mebelshik Pro"
SectionEnd
