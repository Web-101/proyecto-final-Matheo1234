let reservaActual = null;

document.addEventListener('DOMContentLoaded', () => {
    const datos = localStorage.getItem('ultima_reserva');

    if (!datos) {
        window.location.href = 'index.html';
        return;
    }

    reservaActual = JSON.parse(datos);
    renderizarTicket(reservaActual);
});

function renderizarTicket(reserva) {
    document.getElementById('final-thumb').src = reserva.imagen || '';
    document.getElementById('final-title').textContent = reserva.peliculaTitulo || '---';
    document.getElementById('final-codigo').textContent = reserva.codigo || '---';

    const fecha = new Date(reserva.fecha);
    const fechaTexto = fecha.toLocaleDateString('es-BO', { day: '2-digit', month: 'short' });
    document.getElementById('final-datetime').textContent = `${fechaTexto} — ${reserva.horario} HRS`;
    document.getElementById('final-room').textContent = reserva.sala;
    document.getElementById('final-seats').textContent = (reserva.asientos || []).slice().sort().join(', ');
    document.getElementById('final-total').textContent = `$${Number(reserva.total || 0).toFixed(2)}`;

    // Generamos un código QR con la información del ticket usando una API pública
    const contenidoQR = encodeURIComponent(
        `CineMovie | ${reserva.peliculaTitulo} | ${reserva.sala} | ${reserva.horario} | Asientos: ${(reserva.asientos || []).join(',')} | Código: ${reserva.codigo}`
    );
    document.getElementById('final-qr').src =
        `https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${contenidoQR}`;
}

function descargarTicket() {
    if (!reservaActual) return;

    const contenido = `

            CINEMOVIE - TICKET

Código:     ${reservaActual.codigo}
Película:   ${reservaActual.peliculaTitulo}
Sala:       ${reservaActual.sala}
Horario:    ${reservaActual.horario} hrs
Asientos:   ${(reservaActual.asientos || []).slice().sort().join(', ')}
Total:      $${Number(reservaActual.total || 0).toFixed(2)}

      ¡Gracias por tu compra!

`.trim();

    const blob = new Blob([contenido], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `ticket-${reservaActual.codigo}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
