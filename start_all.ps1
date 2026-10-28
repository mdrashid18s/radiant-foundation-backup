# Start All Services for Radiant Foundation NGO

Write-Host "Starting Radiant Foundation NGO Local Servers..." -ForegroundColor Cyan

# 1. Start Laravel APIs on Port 8001
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd apis; C:\xampp\php\php.exe artisan serve --port=8001" -WindowStyle Minimized

# 2. Start Frontend on Port 3002
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev" -WindowStyle Minimized

# 3. Start Backend Admin on Port 3003
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; npm run dev" -WindowStyle Minimized

Start-Sleep -Seconds 3

# Open in default browser
Start-Process "http://localhost:3002/ngo/"
Start-Process "http://localhost:3003/"

Write-Host "All servers started!" -ForegroundColor Green
Write-Host "Frontend:      http://localhost:3002/ngo/" -ForegroundColor Yellow
Write-Host "Admin Backend: http://localhost:3003/" -ForegroundColor Yellow
Write-Host "Laravel APIs:  http://localhost:8001/api/v1" -ForegroundColor Yellow
