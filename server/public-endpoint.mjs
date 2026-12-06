import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import https from 'node:https';

export function isPublicAddress(address) {
  // Reject IPv6 and mapped addresses conservatively; the status endpoint must have public IPv4.
  if (isIP(address) !== 4) return false;
  const [a, b] = address.split('.').map(Number);
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && [0, 2, 168].includes(b)) ||
    (a === 198 && [18, 19, 51].includes(b)) ||
    (a === 203 && b === 0)
  );
}

export async function publicEndpointJson(value) {
  const url = new URL(value);
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.hash ||
    (url.port && url.port !== '443')
  )
    throw Error('Unsafe status endpoint');
  const addresses = await lookup(url.hostname, { all: true });
  if (!addresses.length || addresses.some((item) => !isPublicAddress(item.address)))
    throw Error('Unsafe destination');
  // Pin the validated result so DNS cannot change between validation and connection.
  return new Promise((resolve, reject) => {
    const request = https.get(
      url,
      {
        lookup: (_hostname, options, callback) =>
          options.all
            ? callback(null, [addresses[0]])
            : callback(null, addresses[0].address, addresses[0].family),
      },
      (response) => {
        if (response.statusCode !== 200) {
          response.resume();
          reject(Error('Status unavailable'));
          return;
        }
        const chunks = [];
        let bytes = 0;
        response.on('data', (chunk) => {
          bytes += chunk.length;
          if (bytes > 1000000) request.destroy(Error('Status response too large'));
          else chunks.push(chunk);
        });
        response.on('end', () => {
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
          } catch (error) {
            reject(error);
          }
        });
        response.on('error', reject);
      },
    );
    const timer = setTimeout(() => request.destroy(Error('Status timeout')), 9000);
    request.on('close', () => clearTimeout(timer));
    request.on('error', reject);
  });
}
