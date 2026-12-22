// Reenvía los puertos del aula y de la tienda. Docker no publica puertos de una red interna:
// esta pieza es la única que toca las dos redes, y los servicios siguen sin salida a internet.
import { connect, createServer } from 'node:net';

for (const [port, host] of [[4310, 'classroom'], [4311, 'store']]) {
  createServer((client) => {
    const service = connect(port, host);
    const close = () => { client.destroy(); service.destroy(); };
    client.on('error', close).on('close', close);
    service.on('error', close).on('close', close);
    client.pipe(service).pipe(client);
  }).listen(port, '0.0.0.0');
}
