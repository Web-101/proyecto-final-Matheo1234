document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');

    if (!id) {
        window.location.href = 'index.html';
        return;
    }

    fetch(`/api/peliculas/${id}`)
        .then(res => {
            if (!res.ok) throw new Error('Película no encontrada');
            return res.json();
        })
        .then(pelicula => renderizarPelicula(pelicula))
        .catch(() => {
            document.getElementById('titulo-pelicula').textContent = 'Película no encontrada';
        });
});

function renderizarPelicula(pelicula) {
    // Guardamos los datos base de la película para usarlos en las

    localStorage.setItem('pelicula_id', pelicula.id);
    localStorage.setItem('pelicula_titulo', pelicula.titulo);
    localStorage.setItem('pelicula_imagen', pelicula.imagen);

    document.getElementById('poster-img').src = pelicula.imagen;
    document.getElementById('poster-img').alt = pelicula.titulo;
    document.getElementById('titulo-pelicula').textContent = pelicula.titulo;
    document.getElementById('etiquetas-pelicula').textContent = `ESTRENO · ${pelicula.rating} / 10`;
    document.getElementById('genero-pelicula').innerHTML =
        `<span>${pelicula.genero}</span><span>${pelicula.duracion}</span>`;
    document.getElementById('sinopsis-pelicula').textContent = pelicula.sinopsis;

    const contenedorSalas = document.getElementById('contenedor-salas');

    if (!pelicula.funciones || pelicula.funciones.length === 0) {
        contenedorSalas.innerHTML = '<p>No hay funciones disponibles para esta película.</p>';
        return;
    }

    // Las salas se ordenan por número Salón 1, Salón 2, Salón 3

    const funcionesOrdenadas = pelicula.funciones.slice().sort((a, b) => a.sala.localeCompare(b.sala));

    contenedorSalas.innerHTML = funcionesOrdenadas.map(funcion => `
        <div class="fila-salon">
            <h4 class="nombre-salon">${funcion.sala}</h4>
            <div class="horarios-lista">
                ${funcion.horarios.map(hora => `
                    <button class="boton-hora" onclick="seleccionarHorario(this, '${funcion.sala}', '${hora}')">
                        ${hora}
                    </button>
                `).join('')}
            </div>
        </div>
    `).join('');
}

function seleccionarHorario(btn, sala, hora) {
  
    document.querySelectorAll('.boton-hora').forEach(b => b.classList.remove('seleccionado'));
    btn.classList.add('seleccionado');

    // Guardamos la función elegida 
    localStorage.setItem('funcion_sala', sala);
    localStorage.setItem('funcion_horario', hora);

    document.getElementById('btn-asientos').disabled = false;
}

function irAsientos() {
    window.location.href = 'asientos.html';
}
