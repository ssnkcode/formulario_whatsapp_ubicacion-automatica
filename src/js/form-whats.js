// Número de WhatsApp configurado en el código
const whatsappNumber = "543541682310";
let userCoordinates = null;
let locationObtained = false;

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('pedidoForm');
    const successMessage = document.getElementById('successMessage');
    const loadingMessage = document.getElementById('loadingMessage');
    const locationMessage = document.getElementById('locationMessage');
    const locationText = document.getElementById('locationText');
    const enviarBtn = document.getElementById('enviarBtn');
    const locationToggle = document.getElementById('locationToggle');
    const autoLocationBtn = document.getElementById('autoLocationBtn');
    
    // Formatear automáticamente el número de teléfono mientras se escribe
    const telefonoInput = document.getElementById('telefono');
    telefonoInput.addEventListener('input', function(e) {
        let value = e.target.value.replace(/\D/g, '');
        
        if (value.length > 0) {
            // Formatear según el patrón argentino
            if (value.length <= 2) {
                value = '+' + value;
            } else if (value.length <= 4) {
                value = '+' + value.substring(0, 2) + ' ' + value.substring(2);
            } else if (value.length <= 7) {
                value = '+' + value.substring(0, 2) + ' ' + value.substring(2, 4) + ' ' + value.substring(4);
            } else if (value.length <= 11) {
                value = '+' + value.substring(0, 2) + ' ' + value.substring(2, 4) + ' ' + value.substring(4, 7) + '-' + value.substring(7, 11);
            } else {
                value = '+' + value.substring(0, 2) + ' ' + value.substring(2, 4) + ' ' + value.substring(4, 7) + '-' + value.substring(7, 11);
            }
        }
        
        e.target.value = value;
    });
    
    // Obtener ubicación automática
    function getCurrentLocation() {
        if (!navigator.geolocation) {
            locationText.textContent = "Geolocalización no soportada por tu navegador";
            locationMessage.style.display = 'block';
            return;
        }
        
        locationText.textContent = "Obteniendo ubicación...";
        locationMessage.style.display = 'block';
        
        navigator.geolocation.getCurrentPosition(
            function(position) {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                
                // Guardar coordenadas
                userCoordinates = { lat, lng };
                locationObtained = true;
                
                // Actualizar campos de coordenadas
                document.getElementById('latitud').value = lat.toFixed(6);
                document.getElementById('longitud').value = lng.toFixed(6);
                
                // Obtener dirección usando Nominatim (OpenStreetMap)
                fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
                    .then(response => response.json())
                    .then(data => {
                        if (data.address) {
                            // Rellenar automáticamente los campos de dirección (si están vacíos)
                            if (!document.getElementById('calle').value) {
                                document.getElementById('calle').value = data.address.road || data.address.street || '';
                            }
                            if (!document.getElementById('altura').value) {
                                document.getElementById('altura').value = data.address.house_number || '';
                            }
                            if (!document.getElementById('barrio').value) {
                                document.getElementById('barrio').value = data.address.suburb || data.address.neighbourhood || data.address.quarter || '';
                            }
                            if (!document.getElementById('ciudad').value) {
                                document.getElementById('ciudad').value = data.address.city || data.address.town || data.address.village || '';
                            }
                            
                            locationText.textContent = `Ubicación detectada: ${data.address.road || ''} ${data.address.house_number || ''}, ${data.address.city || data.address.town || ''}`;
                        } else {
                            locationText.textContent = `Ubicación detectada: Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`;
                        }
                    })
                    .catch(error => {
                        console.error('Error obteniendo dirección:', error);
                        locationText.textContent = `Ubicación detectada: Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`;
                    });
            },
            function(error) {
                let errorMessage = "No se pudo obtener la ubicación: ";
                switch(error.code) {
                    case error.PERMISSION_DENIED:
                        errorMessage += "Permiso denegado por el usuario";
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMessage += "Información de ubicación no disponible";
                        break;
                    case error.TIMEOUT:
                        errorMessage += "Tiempo de espera agotado";
                        break;
                    default:
                        errorMessage += "Error desconocido";
                }
                locationText.textContent = errorMessage;
                locationObtained = false;
            }
        );
    }
    
    // Evento para el botón de ubicación automática
    locationToggle.addEventListener('click', getCurrentLocation);
    autoLocationBtn.addEventListener('click', getCurrentLocation);
    
    // Manejar el envío del formulario
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Obtener los valores del formulario
        const nombre = document.getElementById('nombre').value.trim();
        const telefono = document.getElementById('telefono').value.trim();
        const calle = document.getElementById('calle').value.trim();
        const altura = document.getElementById('altura').value.trim();
        const barrio = document.getElementById('barrio').value.trim();
        const ciudad = document.getElementById('ciudad').value.trim();
        const pedido = document.getElementById('pedido').value.trim();
        const latitud = document.getElementById('latitud').value.trim();
        const longitud = document.getElementById('longitud').value.trim();
        
        // Validar campos obligatorios (solo nombre, teléfono y pedido)
        if (!nombre || !telefono || !pedido) {
            alert("Por favor, completa los campos obligatorios: Nombre, Teléfono y Descripción del Pedido.");
            return;
        }
        
        // Validar que haya al menos ubicación (coordenadas O dirección manual)
        const hasCoordinates = latitud && longitud;
        const hasManualAddress = calle && altura && barrio && ciudad;
        
        if (!hasCoordinates && !hasManualAddress) {
            alert("Por favor, proporciona una ubicación. Puedes usar el botón 'Usar mi ubicación actual automáticamente' o completar los campos de dirección manualmente.");
            return;
        }
        
        // Mostrar mensaje de carga
        loadingMessage.style.display = 'block';
        successMessage.style.display = 'none';
        enviarBtn.disabled = true;
        enviarBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Procesando...';
        
        // Crear la dirección completa si se proporcionó
        let direccionCompleta = "";
        if (hasManualAddress) {
            direccionCompleta = `${calle} ${altura}, ${barrio}, ${ciudad}`;
        }
        
        // Crear enlace de Google Maps
        let mapsURL = "";
        if (hasCoordinates) {
            // Priorizar coordenadas si están disponibles
            mapsURL = `https://www.google.com/maps?q=${latitud},${longitud}`;
        } else if (hasManualAddress) {
            // Si no hay coordenadas, usar la dirección manual
            mapsURL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccionCompleta)}`;
        }
        
        // Crear el mensaje para WhatsApp
        let mensaje = `*NUEVO PEDIDO CON UBICACIÓN*%0A%0A` +
                      `*📋 Datos del Cliente:*%0A` +
                      `• *Nombre:* ${nombre}%0A` +
                      `• *Teléfono:* ${telefono}%0A%0A`;
        
        // Sección de dirección
        mensaje += `*📍 Dirección de Entrega:*%0A`;
        
        if (hasManualAddress) {
            mensaje += `• *Calle:* ${calle} ${altura}%0A` +
                       `• *Barrio:* ${barrio}%0A` +
                       `• *Ciudad:* ${ciudad}%0A`;
        }
        
        if (hasCoordinates) {
            mensaje += `• *Coordenadas:* ${latitud}, ${longitud}%0A`;
        }
        
        mensaje += `• *Enlace de Ubicación:* ${mapsURL}%0A%0A` +
                   `*🛒 Detalle del Pedido:*%0A` +
                   `${pedido}%0A%0A`;
        
        // Agregar información sobre el tipo de ubicación usada
        if (hasCoordinates && !hasManualAddress) {
            mensaje += `_📍 Ubicación obtenida automáticamente_%0A`;
        } else if (!hasCoordinates && hasManualAddress) {
            mensaje += `_📍 Ubicación ingresada manualmente_%0A`;
        } else if (hasCoordinates && hasManualAddress) {
            mensaje += `_📍 Ubicación: combinación automática y manual_%0A`;
        }
        
        mensaje += `_📱 Enviado desde formulario web_`;
        
        // Crear la URL de WhatsApp
        const whatsappURL = `https://wa.me/${whatsappNumber}?text=${mensaje}`;
        
        // Simular procesamiento y luego redirigir
        setTimeout(function() {
            loadingMessage.style.display = 'none';
            successMessage.style.display = 'block';
            
            // Redirigir a WhatsApp después de 2 segundos
            setTimeout(function() {
                window.open(whatsappURL, '_blank');
                
                // Restablecer el formulario después de 1 segundo
                setTimeout(function() {
                    form.reset();
                    document.getElementById('latitud').value = '';
                    document.getElementById('longitud').value = '';
                    locationMessage.style.display = 'none';
                    userCoordinates = null;
                    locationObtained = false;
                    successMessage.style.display = 'none';
                    enviarBtn.disabled = false;
                    enviarBtn.innerHTML = '<i class="fab fa-whatsapp"></i> Enviar Pedido con Ubicación por WhatsApp';
                }, 1000);
            }, 2000);
        }, 1500);
    });
    
    // Llenar con datos de ejemplo para prueba
    function fillSampleData() {
        document.getElementById('nombre').value = "María González";
        document.getElementById('telefono').value = "+54 351 123-4567";
        document.getElementById('pedido').value = "2 pizzas grandes de muzzarella, 1 docena de empanadas de carne, 2 litros de gaseosa cola";
    }
    
    // Para propósitos de prueba, puedes descomentar la siguiente línea
    // fillSampleData();
});