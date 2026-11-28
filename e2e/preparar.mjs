// Recria o diretório .e2e/ com uma configuração apontando para um SQLite novo.
import fs from "node:fs";
import path from "node:path";

const dir = path.resolve(".e2e");
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(path.join(dir, "capturas"), { recursive: true });
fs.writeFileSync(
  path.join(dir, "config.json"),
  JSON.stringify({ dados: { provedor: "sqlite", caminho: path.join(dir, "showroom.sqlite") }, arquivos: { provedor: "banco" } }, null, 2),
);
