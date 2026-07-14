document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('contenedor-peliculas');

    fetch('/api/peliculas')
        .then(res => res.json())
        .then(peliculas => {
            grid.innerHTML = peliculas.map(p => `
                <article class="tarjeta">
                    <img src="${p.imagen}" alt="${p.titulo}">
                    <div class="info-pelicula">
                        <p>${p.genero}</p>
                        <h3>${p.titulo}</h3>
                        <button class="boton-detalles" onclick="location.href='detalles.html?id=${p.id}'">VER DETALLES</button>
                    </div>
                </article>
            `).join('');
        })
        .catch(() => {
            grid.innerHTML = '<p class="mensaje-carga">No se pudo conectar con el servidor. Verifica que "npm start" esté corriendo.</p>';
        });
});


function abrirCompras() {
    const fondo = document.getElementById('fondo-modal');
    const lista = document.getElementById('listado-compras');

    fondo.classList.add('activo');
    lista.innerHTML = '<p class="mensaje-carga">Cargando compras...</p>';

    fetch('/api/reservas')
        .then(res => res.json())
        .then(compras => {
            if (!compras || compras.length === 0) {
                lista.innerHTML = '<p class="mensaje-carga">Todavía no hay compras registradas.</p>';
                return;
            }

            lista.innerHTML = compras.slice().reverse().map(c => `
                <div class="fila-compra">
                    <div class="fila-compra-titulo">
                        <span>${c.peliculaTitulo}</span>
                        <span class="fila-compra-codigo">${c.codigo}</span>
                    </div>
                    <div class="fila-compra-detalle">
                        <span>${c.sala} · ${c.horario} hrs</span>
                        <span>Asientos: ${(c.asientos || []).slice().sort().join(', ')}</span>
                        <span class="fila-compra-total">$${Number(c.total || 0).toFixed(2)}</span>
                    </div>
                </div>
            `).join('');
        })
        .catch(() => {
            lista.innerHTML = '<p class="mensaje-carga">No se pudo cargar el historial de compras.</p>';
        });
}

function cerrarCompras() {
    document.getElementById('fondo-modal').classList.remove('activo');
}


function reiniciarSistema() {
    const confirmado = confirm('Esto liberará todos los asientos y borrará el historial de compras. ¿Deseas continuar?');
    if (!confirmado) return;

    fetch('/api/reiniciar', { method: 'POST' })
        .then(res => res.json())
        .then(() => {
            alert('El sistema se reinició correctamente.');
            location.reload();
        })
        .catch(() => {
            alert('Ocurrió un error al intentar reiniciar el sistema.');
        });
}
