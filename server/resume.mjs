// A small PDF writer keeps résumé generation available on Vercel without a browser or paid service.
const ascii = (value) =>
  String(value)
    .normalize('NFKD')
    .replace(/[–—]/g, '-')
    .replace(/·/g, '|')
    .replace(/[^\x20-\x7e]/g, '');
const literal = (value) => ascii(value).replace(/[\\()]/g, '\\$&');

export function resumePdf(data) {
  const pages = [];
  let commands = [];
  let y = 790;
  function flush() {
    commands.push(`BT /F1 9 Tf 0.4 0.4 0.4 rg 50 28 Td (Page ${pages.length + 1}) Tj ET`);
    pages.push(commands.join('\n'));
    commands = [];
    y = 790;
  }
  function text(value, size = 10, bold = false) {
    const max = Math.floor(490 / (size * 0.54));
    const words = ascii(value).split(/\s+/);
    const lines = [];
    let line = '';
    for (const word of words) {
      if ((line + ' ' + word).length > max && line) {
        lines.push(line);
        line = '';
      }
      line += (line ? ' ' : '') + word;
    }
    if (line) lines.push(line);
    if (y - lines.length * (size + 4) < 48) flush();
    for (const content of lines) {
      commands.push(
        `BT /${bold ? 'F2' : 'F1'} ${size} Tf 0.12 0.13 0.12 rg 50 ${y} Td (${literal(content)}) Tj ET`,
      );
      y -= size + 4;
    }
    y -= 5;
  }
  function heading(value) {
    y -= 10;
    text(value, 14, true);
  }
  const identity = data.identity;
  text(identity.name, 25, true);
  text(identity.role, 12);
  text(identity.location);
  text(`${identity.publicEmail} | ${identity.phone}`);
  text(identity.intro);
  heading('Education & training');
  for (const item of data.education) {
    text(item.field, 11, true);
    text(`${item.institution || item.level} | ${item.period} | ${item.score} ${item.unit}`);
  }
  heading('Professional experience');
  for (const item of data.career) {
    text(`${item.role} | ${item.company}`, 11, true);
    text(item.period);
    for (const contribution of item.contributions) text('- ' + contribution);
  }
  heading('Technical skills');
  text(data.skills.map((skill) => skill.name).join(' | '));
  if (y < 420) flush();
  heading('Selected projects');
  for (const project of data.projects) {
    text(project.name, 11, true);
    text(project.description);
    text(project.stack.join(' | '));
    text(project.repo, 9);
  }
  heading('Professional profiles');
  for (const [name, url] of Object.entries(identity.links)) text(`${name}: ${url}`, 9);
  if (commands.length) flush();
  const objects = [];
  const add = (value) => {
    objects.push(value);
    return objects.length;
  };
  add('<< /Type /Catalog /Pages 2 0 R >>');
  add('');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  const pageIds = [];
  for (const content of pages) {
    const stream = add(
      `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    );
    pageIds.push(
      add(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${stream} 0 R >>`,
      ),
    );
  }
  objects[1] = `<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] >>`;
  let output = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(output));
    output += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const start = Buffer.byteLength(output);
  output += `xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
    .join('')}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return Buffer.from(output);
}
