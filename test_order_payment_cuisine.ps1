$body = @{ email="user@test.com"; password="password123" } | ConvertTo-Json
$auth = Invoke-RestMethod -Uri "http://localhost:8080/api/v1/auth/login" `
        -Method Post -ContentType "application/json" -Body $body
$token = $auth.accessToken

# 2. Récupérer un menu item (pour avoir un UUID valide)
$menu = Invoke-RestMethod -Uri "http://localhost:8080/api/v1/menu/items"
$itemId = $menu.content[4].id

# 3. Créer order DELIVERY
$orderBody = @{
    orderType = "DELIVERY"
    deliveryAddress = "12 Rue Mohammed V, Casablanca"
    deliveryAddressLat = 33.5731
    deliveryAddressLng = -7.5898
    items = @(@{ menuItemId = $itemId; quantity =1 })
} | ConvertTo-Json -Depth 5
$order = Invoke-RestMethod -Uri "http://localhost:8080/api/v1/orders" `
         -Method Post -ContentType "application/json" -Body $orderBody `
         -Headers @{ Authorization = "Bearer $token" }
Write-Host "Order $($order.id) créée — status=$($order.status) total=$($order.totalCents/100) MAD"

# 4. Init paiement
$payBody = @{ orderId = $order.id; amountCents = $order.totalCents; currency = $order.currency } | ConvertTo-Json
$payment = Invoke-RestMethod -Uri "http://localhost:8080/api/v1/payments/initiate" `
           -Method Post -ContentType "application/json" -Body $payBody `
           -Headers @{ Authorization = "Bearer $token" }
Write-Host "Payment $($payment.id) initié — status=$($payment.status)"

# 5. Confirmer (mock dev)
Start-Sleep -Seconds 1
$confirmed = Invoke-RestMethod -Uri "http://localhost:8080/api/v1/payments/$($payment.id)/confirm" `
             -Method Post -Headers @{ Authorization = "Bearer $token" }
Write-Host "Payment validé — status=$($confirmed.status)"

# 6. Vérifier que l'order est passée à PAID (laisser ~500ms pour l'event)
Start-Sleep -Seconds 1
$finalOrder = Invoke-RestMethod -Uri "http://localhost:8080/api/v1/orders/$($order.id)" `
              -Headers @{ Authorization = "Bearer $token" }
Write-Host "Order finale — status=$($finalOrder.status)"
