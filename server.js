const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;


app.use(cors());
app.use(express.json());


app.use(express.static(__dirname));


const rutaPeliculas = path.join(__dirname, 'registros', 'peliculas.json');
const rutaAsientos = path.join(__dirname, 'registros', 'asientos_estado.json');
const rutaReservas = path.join(__dirname, 'registros', 'reservas.json');

let peliculas = JSON.parse(fs.readFileSync(rutaPeliculas, 'utf-8'));
let asientosOcupados = JSON.parse(fs.readFileSync(rutaAsientos, 'utf-8'));


let reservas = fs.existsSync(rutaReservas)
  ? JSON.parse(fs.readFileSync(rutaReservas, 'utf-8'))
  : [];
let siguienteReservaId = reservas.reduce((max, r) => Math.max(max, r.id), 0) + 1;

console.log(`✅ Se cargaron ${peliculas.length} películas desde peliculas.json`);
console.log(`✅ Se cargó el estado de asientos de ${Object.keys(asientosOcupados).length} funciones`);
console.log(`✅ Se cargaron ${reservas.length} compras previas desde reservas.json`);


function guardarAsientos() {
  fs.writeFileSync(rutaAsientos, JSON.stringify(asientosOcupados, null, 2), 'utf-8');
}

// Guarda el historial de compras/reservas en el disco.
function guardarReservas() {
  fs.writeFileSync(rutaReservas, JSON.stringify(reservas, null, 2), 'utf-8');
}


function llaveFuncion(peliculaId, sala, horario) {
  return `${peliculaId}_${sala}_${horario}`;
}

// =======================================================================
// CRUD DE PELÍCULAS  ->  /api/peliculas
// =======================================================================

// GET /api/peliculas -> obtener todas las películas (cartelera)
app.get('/api/peliculas', (req, res) => {
  res.json(peliculas);
});

// GET /api/peliculas/:id -> obtener una película por id (detalles)
app.get('/api/peliculas/:id', (req, res) => {
  const pelicula = peliculas.find((p) => p.id === req.params.id);

  if (!pelicula) {
    return res.status(404).json({ mensaje: 'Película no encontrada' });
  }

  res.json(pelicula);
});

// POST /api/peliculas -> crear una nueva película
app.post('/api/peliculas', (req, res) => {
  const { id, titulo, genero, duracion, rating, imagen, sinopsis, funciones } = req.body;

  if (!id || !titulo) {
    return res.status(400).json({ mensaje: 'Los campos "id" y "titulo" son obligatorios' });
  }

  if (peliculas.some((p) => p.id === id)) {
    return res.status(409).json({ mensaje: 'Ya existe una película con ese id' });
  }

  const nuevaPelicula = {
    id,
    titulo,
    genero: genero || '',
    duracion: duracion || '',
    rating: rating || '',
    imagen: imagen || '',
    sinopsis: sinopsis || '',
    funciones: Array.isArray(funciones) ? funciones : []
  };

  peliculas.push(nuevaPelicula);
  res.status(201).json(nuevaPelicula);
});

// PUT /api/peliculas/:id -> actualizar una película existente
app.put('/api/peliculas/:id', (req, res) => {
  const index = peliculas.findIndex((p) => p.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ mensaje: 'Película no encontrada' });
  }

  const { titulo, genero, duracion, rating, imagen, sinopsis, funciones } = req.body;

  peliculas[index] = {
    ...peliculas[index],
    titulo: titulo ?? peliculas[index].titulo,
    genero: genero ?? peliculas[index].genero,
    duracion: duracion ?? peliculas[index].duracion,
    rating: rating ?? peliculas[index].rating,
    imagen: imagen ?? peliculas[index].imagen,
    sinopsis: sinopsis ?? peliculas[index].sinopsis,
    funciones: Array.isArray(funciones) ? funciones : peliculas[index].funciones
  };

  res.json(peliculas[index]);
});

// DELETE /api/peliculas/:id -> eliminar una película
app.delete('/api/peliculas/:id', (req, res) => {
  const index = peliculas.findIndex((p) => p.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ mensaje: 'Película no encontrada' });
  }

  const [eliminada] = peliculas.splice(index, 1);
  res.json({ mensaje: 'Película eliminada correctamente', pelicula: eliminada });
});


// ASIENTOS  ->  /api/asientos

// GET /api/asientos?peliculaId=...&sala=...&horario=...
// Devuelve el arreglo de asientos ocupados para esa función específica.
app.get('/api/asientos', (req, res) => {
  const { peliculaId, sala, horario } = req.query;

  if (!peliculaId || !sala || !horario) {
    return res
      .status(400)
      .json({ mensaje: 'Se requieren los parámetros peliculaId, sala y horario' });
  }

  const llave = llaveFuncion(peliculaId, sala, horario);
  const ocupados = asientosOcupados[llave] || [];

  res.json({ llave, ocupados });
});

// POST /api/asientos/reservar -> marca asientos como ocupados y lo
// guarda de inmediato en asientos_estado.json para que el cambio sea
// permanente 
app.post('/api/asientos/reservar', (req, res) => {
  const { peliculaId, sala, horario, asientos } = req.body;

  if (!peliculaId || !sala || !horario || !Array.isArray(asientos) || asientos.length === 0) {
    return res.status(400).json({
      mensaje: 'Se requieren peliculaId, sala, horario y un arreglo "asientos" con al menos un asiento'
    });
  }

  const llave = llaveFuncion(peliculaId, sala, horario);
  const ocupadosActuales = asientosOcupados[llave] || [];

  const conflicto = asientos.find((a) => ocupadosActuales.includes(a));
  if (conflicto) {
    return res.status(409).json({
      mensaje: `El asiento ${conflicto} ya fue tomado por otro cliente`,
      ocupados: ocupadosActuales
    });
  }

  asientosOcupados[llave] = [...ocupadosActuales, ...asientos];
  guardarAsientos();

  res.status(201).json({
    mensaje: 'Asientos reservados correctamente',
    ocupados: asientosOcupados[llave]
  });
});


// RESERVAS / COMPRAS  ->  /api/reservas


// GET /api/reservas -> listar todas las compras confirmadas
app.get('/api/reservas', (req, res) => {
  res.json(reservas);
});

// GET /api/reservas/:id -> obtener una compra por id (para el ticket final)
app.get('/api/reservas/:id', (req, res) => {
  const reserva = reservas.find((r) => r.id === parseInt(req.params.id));

  if (!reserva) {
    return res.status(404).json({ mensaje: 'Reserva no encontrada' });
  }

  res.json(reserva);
});

// POST /api/reservas -> confirmar una compra (crea el "recibo" digital)

app.post('/api/reservas', (req, res) => {
  const { peliculaId, peliculaTitulo, imagen, sala, horario, asientos, total } = req.body;

  if (!peliculaId || !sala || !horario || !Array.isArray(asientos) || asientos.length === 0) {
    return res.status(400).json({
      mensaje: 'Faltan datos obligatorios para confirmar la reserva'
    });
  }

  const nuevaReserva = {
    id: siguienteReservaId++,
    peliculaId,
    peliculaTitulo: peliculaTitulo || '',
    imagen: imagen || '',
    sala,
    horario,
    asientos,
    total: total || 0,
    fecha: new Date().toISOString(),
    codigo: `CM-${Date.now().toString(36).toUpperCase()}`
  };

  reservas.push(nuevaReserva);
  guardarReservas();
  res.status(201).json(nuevaReserva);
});

// DELETE /api/reservas/:id -> cancelar una reserva
app.delete('/api/reservas/:id', (req, res) => {
  const index = reservas.findIndex((r) => r.id === parseInt(req.params.id));

  if (index === -1) {
    return res.status(404).json({ mensaje: 'Reserva no encontrada' });
  }

  const [eliminada] = reservas.splice(index, 1);
  guardarReservas();
  res.json({ mensaje: 'Reserva cancelada correctamente', reserva: eliminada });
});


// REINICIO GENERAL  ->  /api/reiniciar


// POST /api/reiniciar -> libera todos los asientos y borra el historial
// de compras
app.post('/api/reiniciar', (req, res) => {
  asientosOcupados = {};
  reservas = [];
  siguienteReservaId = 1;

  guardarAsientos();
  guardarReservas();

  res.json({ mensaje: 'Los asientos y las compras se reiniciaron correctamente' });
});

-
app.get('/api', (req, res) => {
  res.json({
    mensaje: 'API de CineMovie',
    endpoints: {
      'GET /api/peliculas': 'Obtener todas las películas',
      'GET /api/peliculas/:id': 'Obtener una película por id',
      'POST /api/peliculas': 'Crear una nueva película',
      'PUT /api/peliculas/:id': 'Actualizar una película existente',
      'DELETE /api/peliculas/:id': 'Eliminar una película',
      'GET /api/asientos?peliculaId&sala&horario': 'Obtener asientos ocupados de una función',
      'POST /api/asientos/reservar': 'Reservar (ocupar) asientos de una función',
      'GET /api/reservas': 'Obtener todas las reservas/compras',
      'GET /api/reservas/:id': 'Obtener una reserva por id',
      'POST /api/reservas': 'Confirmar una compra y generar el ticket',
      'DELETE /api/reservas/:id': 'Cancelar una reserva',
      'POST /api/reiniciar': 'Liberar todos los asientos y borrar el historial de compras'
    }
  });
});

app.listen(PORT, () => {
  console.log(` Servidor CineMovie corriendo en http://localhost:${PORT}`);
  console.log(` Frontend disponible en http://localhost:${PORT}/index.html`);
  console.log(` API disponible en http://localhost:${PORT}/api`);
});
