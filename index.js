#!/usr/bin/env node
import fs from "fs";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import { SerialPort } from "serialport";

const API_URL = "https://test/api/lab-bh-results";

const WBC_INDEX = 35;
// --- Definición de campos ---
// [Nombre, Longitud, Decimales]
const FIELDS = [
  ["WBC", 4, 1],
  ["Lymph#", 4, 1],
  ["Mid#", 4, 1],
  ["Gran#", 4, 1],
  ["Lymph%", 3, 1],
  ["Mid%", 3, 1],
  ["Gran%", 3, 1],
  ["RBC", 3, 1],
  ["HGB", 3, 0],
  ["MCHC", 4, 0],
  ["MCV", 4, 1],
  ["MCH", 4, 1],
  ["RDW-CV", 3, 1],
  ["HCT", 3, 1],
  ["PLT", 4, 0],
  ["MPV", 3, 1],
  ["PDW", 3, 1],
  ["PCT", 3, 3],
  ["RDW-SD", 4, 1],
];

async function processData(rawData) {
  if (typeof rawData !== 'string') {
    console.error("Datos inválidos: no es una cadena de texto.");
    return false;
  }

  const orderId = Number(rawData.substr(12, 10));
  if (isNaN(orderId) || orderId <= 0) {
    console.error("ID de orden inválido en datos recibidos.");
    return false;
  }

  console.log(`Procesando datos para ID de orden: ${orderId}`);

  const frame = {}
  let offset = WBC_INDEX;
  FIELDS.forEach((field) => {
    const index = offset
    const name = field[0];
    const length = field[1];
    const decimals = field[2];

    // console.log(`Extrayendo ${name} desde índice ${index} con longitud ${length}`);

    frame[name] = rawData.substr(index, length);

    // console.log(`Valor bruto de ${name}: "${frame[name]}"`);

    frame[name] = parseFloat(frame[name]);
    frame[name] = frame[name] / Math.pow(10, decimals);

    if (isNaN(frame[name])) {
      frame[name] = 0;
    }

    offset += length;
  });

  console.log("Frame decodificado:", frame);

  // Enviar a API
  const payload = {
    orderId: Number(orderId),
    wbc: frame["WBC"],
    "lymph%": frame["Lymph%"],
    "mid%": frame["Mid%"],
    "gran%": frame["Gran%"],
    "lymph#": frame["Lymph#"],
    "mid#": frame["Mid#"],
    "gran#": frame["Gran#"],
    rbc: frame["RBC"],
    hgb: frame["HGB"],
    hct: frame["HCT"],
    mcv: frame["MCV"],
    mch: frame["MCH"],
    mchc: frame["MCHC"],
    plt: frame["PLT"],
  };

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const { message } = await res.json();
      throw new Error(message || `HTTP ${res.status} ${res.statusText}`);
    }

    const { data } = await res.json();

    const { labResults, estimateId } = data;

    if (labResults && estimateId) {
      console.info(`Resultados almacenados para orden ${estimateId}`);
      console.table(labResults);
      return;
    }

    throw new Error("Ocurrió un error al enviar los resultados a SISLAB");
  } catch (err) {
    console.error("❌ Error enviando a API:", err.message);
  }

  return true;
}

// --- Función principal ---
async function main() {
  const argv = yargs(hideBin(process.argv))
    .option("serial", { alias: "s", type: "string", describe: "Puerto serial (ej: COM3)" })
    .option("infile", { type: "string", describe: "Archivo de prueba" })
    .option("out", { alias: "o", type: "string", describe: "Archivo CSV de salida" })
    .help()
    .parse();

  if (!argv.serial && !argv.infile) {
    console.error("❌ Debes pasar al menos --serial <puerto> o --infile <archivo>.");
    process.exit(1);
  }

  let outFile = argv.out || (argv.infile ? argv.infile + ".csv" : "serial_output.csv");

  // Flujo de prueba con archivo
  if (argv.infile) {
    const raw = fs.readFileSync(argv.infile, "utf-8");
    await processData(raw, outFile);
  }

  // Flujo real con puerto serial
  if (argv.serial) {
    const port = new SerialPort({
      path: argv.serial,
      baudRate: 9600,
      dataBits: 7,
      parity: "none",
      stopBits: 1,
      flowControl: false,
      autoOpen: true,
    });

    let serialBuffer = "";
    const STX = String.fromCharCode(2);
    const SUB = String.fromCharCode(26);

    port.on("data", async (chunk) => {
      serialBuffer += chunk.toString("utf-8");
      while (true) {
        const startIdx = serialBuffer.indexOf(STX);
        const endIdx = serialBuffer.indexOf(SUB, startIdx + 1);
        if (startIdx === -1 || endIdx === -1) break;
        const packet = serialBuffer.slice(startIdx + 1, endIdx);
        await processData(packet, outFile);
        serialBuffer = serialBuffer.slice(endIdx + 1);
      }
    });

    port.on("error", (err) => {
      console.error("❌ Error en puerto serial:", err.message);
    });

    console.log(`📡 Escuchando puerto serial ${argv.serial}...`);
  }
}

// --- Ejecutar main ---
main().catch((err) => {
  console.error("❌ Error en ejecución:", err);
  process.exit(1);
});
