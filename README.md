Test de modification 

COmmande pour generer clé tauri

npx tauri signer generate -w "$env:USERPROFILE\.tauri\nexus-finance.key"

git add .                         
>> git commit -m "feat: add settings and profile pages (v0.2.0)"
>> git push origin main
>> git tag v0.2.0
>> git push origin v0.2.0