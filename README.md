SISLAB BH Parser

Script en Node.js para decodificar tramas RS-232 provenientes de analizadores hematológicos (por ejemplo, Mindray o similares), extraer los resultados de los parámetros de sangre y enviarlos automáticamente al sistema SISLAB mediante su API REST.

Características:
- Lee datos desde puertos seriales RS-232 o archivos de prueba.
- Decodifica los valores de analitos (WBC, RBC, HGB, HCT, PLT, etc.) basados en posiciones fijas.
- Convierte automáticamente los datos crudos a valores numéricos con sus decimales correctos.
- Envía los resultados directamente al endpoint: API_URL 
- Compatible con cualquier analizador que use un formato ASCII con delimitadores STX (0x02) y SUB (0x1A).
- Permite registrar o depurar los datos en consola o guardarlos como CSV.

Requisitos:
- Node.js v18+
- npm o yarn
- Puerto serial activo o archivo de prueba .txt con tramas RS-232

Instalación:
1. Clona el repositorio:
   git clone https://github.com/JAlejandroRP/wiener-lab-counter-19
2. ```cd wiener-lab-counter-19```

3. Instala las dependencias:
   npm install

Uso:

Modo archivo (para pruebas):
node index.js --infile ejemplo.txt

Modo serial (para conexión en vivo):
node index.js --serial COM3

Campos decodificados:
Campo | Longitud | Decimales
WBC | 4 | 1
Lymph# | 4 | 1
Mid# | 4 | 1
Gran# | 4 | 1
Lymph% | 3 | 1
Mid% | 3 | 1
Gran% | 3 | 1
RBC | 3 | 1
HGB | 3 | 0
MCHC | 4 | 0
MCV | 4 | 1
MCH | 4 | 1
RDW-CV | 3 | 1
HCT | 3 | 1
PLT | 4 | 0
MPV | 3 | 1
PDW | 3 | 1
PCT | 3 | 3
RDW-SD | 4 | 1

Licencia:
MIT © 2025 — [KaabCloud - SISLAB]
