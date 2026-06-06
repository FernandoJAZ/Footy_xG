(function extraerSeisListasFootyStats() {
    console.log("📊 Analizando las 6 listas de xG/xGA (visibles y ocultas)...");

    // Seleccionamos todos los bloques de listas que hay en la pantalla
    const lists = document.querySelectorAll('.ui-list');
    if (lists.length === 0) {
        console.error("❌ No se encontraron listas con la clase '.ui-list'.");
        return;
    }

    // Estructura para almacenar los datos consolidados por equipo
    // Clave: Nombre del equipo -> Valor: Objeto con sus métricas
    const consolidado = {};
    const todasLasMetricas = new Set();

    lists.forEach(list => {
        // Encontrar el título de esta lista específica subiendo al contenedor e identificando el h2
        const contenedorPadre = list.closest('.cf.w100') || list.parentElement;
        const headerEl = contenedorPadre ? contenedorPadre.querySelector('h2') : null;
        
        if (!headerEl) return; // Si no tiene título, nos saltamos la lista por seguridad

        // Normalizamos el título de la columna (ej: "xG Home", "xG Overall (Per Match)")
        const nombreMetrica = headerEl.innerText.trim();
        todasLasMetricas.add(nombreMetrica);

        // Barremos todas las filas de esta lista en específico (incluidas las hidden)
        const rows = list.querySelectorAll('.list-row');
        
        rows.forEach(row => {
            // 1. Extraer nombre del equipo
            const teamAnchor = row.querySelector('.main > a');
            if (!teamAnchor) return;
            const teamName = teamAnchor.innerText.trim();

            // 2. Extraer el valor numérico de la burbuja
            const bubble = row.querySelector('.action .small-bubble');
            let valor = "";
            if (bubble) {
                const cloneBubble = bubble.cloneNode(true);
                const spanInside = cloneBubble.querySelector('span');
                if (spanInside) spanInside.remove(); // Quitamos el "xG" o "xGA" de adentro
                
                valor = cloneBubble.innerText.trim();
                // Reemplazamos punto por coma para Excel
                if (!isNaN(valor) && valor.includes('.')) {
                    valor = valor.replace('.', ',');
                }
            }

            // 3. Si el equipo no está en nuestro contenedor global, lo creamos
            if (!consolidado[teamName]) {
                consolidado[teamName] = {
                    "Team": teamName
                };
            }

            // Asignamos el valor a la columna correspondiente a esta lista
            consolidado[teamName][nombreMetrica] = valor;
        });
    });

    // Convertimos el mapa consolidado en un array para procesar el CSV
    const listaEquipos = Object.values(consolidado);

    if (listaEquipos.length === 0) {
        console.error("❌ No se pudieron consolidar datos. Comprueba el formato de la página.");
        return;
    }

    // 4. Construcción de los encabezados del CSV dinámicamente basados en los títulos reales de las 6 listas
    const columnasMetricas = Array.from(todasLasMetricas);
    const csvHeaders = ["Team", ...columnasMetricas].join(';');

    // 5. Construcción de las filas emparejadas
    const csvRows = listaEquipos.map(equipo => {
        const fila = [ `"${equipo.Team}"` ];
        columnasMetricas.forEach(metrica => {
            const valorCelda = equipo[metrica] || ""; // Si un equipo no tiene racha en una lista, queda vacío
            fila.push(`"${valorCelda}"`);
        });
        return fila.join(';');
    });

    // Unimos cabecera y cuerpo agregando el BOM (\uFEFF) para las tildes españolas
    const csvContent = "\uFEFF" + csvHeaders + "\n" + csvRows.join("\n");

    // 6. Configurar la descarga del archivo unificado
    const ahora = new Date();
    const f = `${ahora.getFullYear()}-${(ahora.getMonth()+1).toString().padStart(2, '0')}-${ahora.getDate().toString().padStart(2, '0')}`;
    const h = `${ahora.getHours().toString().padStart(2, '0')}-${ahora.getMinutes().toString().padStart(2, '0')}`;
    
    const nombreArchivo = `xg_6_tablas_unificadas_${f}_${h}.csv`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = nombreArchivo;
    link.click();

    console.log(`✅ ¡Éxito absoluto! Procesados ${listaEquipos.length} equipos con sus respectivas columnas métricas.`);
    console.log(`📂 Archivo guardado como: ${nombreArchivo}`);
})();
