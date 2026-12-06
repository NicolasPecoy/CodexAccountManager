!macro customInstall
  SetOutPath "$INSTDIR\resources"
  File /oname=installation.json "${BUILD_RESOURCES_DIR}\installation.json"
  CreateShortCut "$SMPROGRAMS\Codex Account Manager.lnk" "$INSTDIR\CodexAccountManager.exe" "--manager"
  Exec '"$INSTDIR\CodexAccountManager.exe" --background'
!macroend

!macro customUnInstall
  ReadRegStr $R0 HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Codex Account Manager"
  ${If} $R0 == '"$INSTDIR\CodexAccountManager.exe" --background'
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Codex Account Manager"
  ${EndIf}
  Delete "$APPDATA\codex-account-manager\startup-registration.json"
  ; Account data and preferences belong to the user and survive uninstall.
!macroend
