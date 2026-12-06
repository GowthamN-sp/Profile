import { handle } from '../server/service.mjs';
export default function handler(req, res) {
  return handle(req, res, 'status');
}
