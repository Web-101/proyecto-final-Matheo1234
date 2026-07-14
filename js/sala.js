const FILAS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const COLUMNAS = 12;
const PRECIO_ASIENTO = 8; // precio fijo por asiento (demo)

let asientosOcupados = [];
let asientosSeleccionados = [];

// Datos de la función que vienen de la página anterior (detalles.html)
const peliculaId = localStorage.getItem('pelicula_id');
const peliculaTitulo = localStorage.getItem('pelicula_titulo');
const peliculaImagen = localStorage.getItem('pelicula_imagen');
const funcionSala = localStorage.getItem('funcion_sala');
const funcionHorario = localStorage.getItem('funcion_horario');

document.addEventListener('DOMContentLoaded', () => {
    if (!peliculaId || !funcionSala || !funcionHorario) {
        // Si el usuario llegó directo a esta página sin elegir horario, lo regresamos
        window.location.href = 'index.html';
        return;
    }

    document.getElementById('ticket-movie-img').src = peliculaImagen || '';
    document.getElementById('ticket-movie-title').textContent = peliculaTitulo || '---';
    document.getElementById('ticket-fecha').textContent = `Hoy · ${funcionHorario} hrs`;
    document.getElementById('ticket-sala').textContent = funcionSala;

    cargarAsientosOcupados();
});

function cargarAsientosOcupados() {
    const params = new URLSearchParams({
        peliculaId,
        sala: funcionSala,
        horario: funcionHorario
    });

    fetch(`/api/asientos?${params.toString()}`)
        .then(res => res.json())
        .then(data => {
            asientosOcupados = data.ocupados || [];
            renderizarAsientos();
        })
        .catch(() => {
            asientosOcupados = [];
            renderizarAsientos();
        });
}

function renderizarAsientos() {
    const grid = document.getElementById('seats-grid');
    let html = '';

    FILAS.forEach(fila => {
        for (let col = 1; col <= COLUMNAS; col++) {
            const codigo = `${fila}${col}`;
            const ocupado = asientosOcupados.includes(codigo);
            const seleccionado = asientosSeleccionados.includes(codigo);

            const clases = ['seat'];
            if (ocupado) clases.push('occupied');
            if (seleccionado) clases.push('selected');

            html += `<button type="button" class="${clases.join(' ')}" data-codigo="${codigo}" ${ocupado ? 'disabled' : ''} onclick="toggleAsiento('${codigo}')">${codigo}</button>`;
        }
    });

    grid.innerHTML = html;
}

function toggleAsiento(codigo) {
    if (asientosOcupados.includes(codigo)) return;

    const index = asientosSeleccionados.indexOf(codigo);
    if (index === -1) {
        asientosSeleccionados.push(codigo);
    } else {
        asientosSeleccionados.splice(index, 1);
    }

    renderizarAsientos();
    actualizarResumen();
}

function actualizarResumen() {
    const cantidad = asientosSeleccionados.length;
    const total = cantidad * PRECIO_ASIENTO;

    document.getElementById('contador-asientos').textContent = cantidad;
    document.getElementById('lista-asientos').textContent =
        cantidad > 0 ? asientosSeleccionados.slice().sort().join(', ') : 'Ninguno seleccionado';
    document.getElementById('total-precio').textContent = `${total.toFixed(2)}`;

    document.getElementById('btn-confirmar').disabled = cantidad === 0;
}

function confirmarSeleccion() {
    if (asientosSeleccionados.length === 0) return;

    const btn = document.getElementById('btn-confirmar');
    btn.disabled = true;
    btn.textContent = 'PROCESANDO...';

    const total = asientosSeleccionados.length * PRECIO_ASIENTO;

    // 1) Reservamos los asientos elegidos en el servidor
    fetch('/api/asientos/reservar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            peliculaId,
            sala: funcionSala,
            horario: funcionHorario,
            asientos: asientosSeleccionados
        })
    })
        .then(res => res.json().then(data => ({ ok: res.ok, data })))
        .then(({ ok, data }) => {
            if (!ok) {
                alert(data.mensaje || 'No se pudieron reservar los asientos, intenta de nuevo.');
                cargarAsientosOcupados();
                asientosSeleccionados = [];
                actualizarResumen();
                btn.textContent = 'CONFIRMAR SELECCIÓN';
                return Promise.reject('reserva_fallida');
            }

            // 2) Con los asientos ya reservados, generamos el ticket/compra
            return fetch('/api/reservas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    peliculaId,
                    peliculaTitulo,
                    imagen: peliculaImagen,
                    sala: funcionSala,
                    horario: funcionHorario,
                    asientos: asientosSeleccionados,
                    total
                })
            });
        })
        .then(res => res && res.json())
        .then(reserva => {
            if (!reserva) return;
            localStorage.setItem('ultima_reserva', JSON.stringify(reserva));
            window.location.href = 'confirmacion.html';
        })
        .catch(err => {
            if (err !== 'reserva_fallida') {
                console.error(err);
                alert('Ocurrió un error de conexión con el servidor.');
                btn.disabled = false;
                btn.textContent = 'CONFIRMAR SELECCIÓN';
            }
        });
}
