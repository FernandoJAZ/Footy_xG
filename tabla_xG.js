(function extraerHTMLFootyStatsFijo() {
    console.log("📊 Ejecutando extractor optimizado libre de datos ocultos...");
    
    // Selecciona la tabla principal del HTML
    const table = document.querySelector('.full-league-table') || document.querySelector('table');
    
    if (!table) {
        console.error("❌ No se encontró la tabla de la liga.");
        return;
    }

    const data = [];
    const ahora = new Date();
    const f = `${ahora.getFullYear()}-${(ahora.getMonth()+1).toString().padStart(2, '0')}-${ahora.getDate().toString().padStart(2, '0')}`;
    const h = `${ahora.getHours().toString().padStart(2, '0')}-${ahora.getMinutes().toString().padStart(2, '0')}`;

    // Capturamos las filas directas del cuerpo de la tabla
    const rows = table.querySelectorAll('tbody > tr');
    
    rows.forEach(row => {
        const cells = row.children; // Acceso directo a las columnas reales de la fila
        
        if (cells.length >= 9) { 
            const rowData = {};
            
            // 1. Posición (#)
            const posCell = row.querySelector('.position');
            rowData["Pos"] = posCell ? posCell.innerText.trim() : "";
            
            // 2. Nombre del Equipo (Extracción limpia del texto del enlace principal)
            const teamAnchor = row.querySelector('.team > a');
            let teamName = "";
            if (teamAnchor && teamAnchor.childNodes.length > 0) {
                // Captura estrictamente el primer nodo de texto (Nombre del club) y descarta el resto
                teamName = teamAnchor.childNodes[0].textContent.trim();
            } else {
                const teamCell = row.querySelector('.team');
                teamName = teamCell ? teamCell.innerText.split('\n')[0].trim() : "";
            }
            rowData["Team"] = teamName;

            // Helper para limpiar las métricas numéricas individuales y formatear decimales a España
            const extraerNumeroCelda = (celda) => {
                if (!celda) return "";
                // Extrae solo la primera línea de texto de la celda por seguridad
                let texto = celda.innerText.trim().split('\n')[0].trim();
                // Si contiene punto decimal, lo convierte en coma para Excel/Sheets
                if (!isNaN(texto.replace('+', '').replace('-', '')) || texto.includes('.')) {
                    texto = texto.replace('.', ',');
                }
                return texto;
            };

            // 3. Asignación limpia de columnas estadísticas
            rowData["MP"] = extraerNumeroCelda(cells[3]);           // Partidos Jugados
            rowData["xG"] = extraerNumeroCelda(cells[4]);           // Goles Esperados a Favor
            rowData["xGA"] = extraerNumeroCelda(cells[5]);          // Goles Esperados en Contra (xG Against)
            rowData["xGD"] = extraerNumeroCelda(cells[6]);          // Diferencia de xG
            rowData["GF"] = extraerNumeroCelda(cells[7]);           // Goles Reales a Favor
            rowData["GA"] = extraerNumeroCelda(cells[8]);           // Goles Reales en Contra
            rowData["xG_vs_Actual"] = extraerNumeroCelda(cells[9]);  // Relación xG vs Goles Reales

            // Guardamos la fila únicamente si el nombre del equipo es válido
            if (rowData["Team"]) {
                data.push(rowData);
            }
        }
    });

    if (data.length === 0) {
        console.error("❌ No se pudieron procesar las filas. Estructura cambiada o vacía.");
        return;
    }

    // 4. Formatear la estructura a formato CSV estándar (; como separador)
    const csvHeaders = Object.keys(data[0]).join(';');
    const csvRows = data.map(obj => Object.values(obj).map(v => `"${v}"`).join(';'));
    
    // Incorpora el prefijo BOM (\uFEFF) para forzar a Excel a leer las tildes españolas correctamente
    const csvContent = "\uFEFF" + csvHeaders + "\n" + csvRows.join("\n");

    // 5. Crear el archivo temporal y ejecutar la descarga del usuario
    const nombreArchivo = `xg_footystats_correcto_${f}_${h}.csv`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = nombreArchivo;
    link.click();

    console.log(`✅ ¡Proceso completado! Archivo generado correctamente: ${nombreArchivo}`);
})();
