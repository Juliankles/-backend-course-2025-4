import http from 'http';
import fs from 'fs/promises';
import { Command } from 'commander';
import { XMLBuilder } from 'fast-xml-parser';

const program = new Command();

program
  .requiredOption('-i, --input <path>', 'input file path')
  .requiredOption('-h, --host <host>', 'server host')
  .requiredOption('-p, --port <port>', 'server port');

program.parse(process.argv);
const options = program.opts();

const { input, host, port } = options;

const server = http.createServer(async (req, res) => {
  try {
    const data = await fs.readFile(input, 'utf-8');
    const banks = JSON.parse(data);

    const url = new URL(req.url, `http://${host}:${port}`);
    const params = url.searchParams;

    let filteredBanks = banks;

    if (params.get('normal') === 'true') {
      filteredBanks = filteredBanks.filter(bank => bank.COD_STATE === 1);
    }

    const showMfo = params.get('mfo') === 'true';

    const builder = new XMLBuilder({ format: true });
    const xmlData = builder.build({
      banks_list: {
        bank: filteredBanks.map(bank => {
          const entry = {
            name: bank.SHORTNAME,
            state_code: bank.COD_STATE
          };
          if (showMfo) entry.mfo_code = bank.MFO;
          return entry;
        })
      }
    });

    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
    res.end(xmlData);
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Cannot read or parse input file');
  }
});

server.listen(port, host, () => {
  console.log(`✅ Server running at http://${host}:${port}/`);
  console.log(`📂 Reading file: ${input}`);
});
