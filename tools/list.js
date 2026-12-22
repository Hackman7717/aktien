// Alle Werte der App. k = Klasse, s = Yahoo-Symbol, n = Name, sec = Branche oder Gruppe, land = Land oder Region.
// Aktien: Symbol|Name|Branche, Finanzwerte mit |1 am Ende (Banken, Versicherer: andere Kennzahlen).
const L = (k, land, s) => s.trim().split('\n').map(l => { const [y, n, sec, x] = l.split('|'); return k === 'aktie' ? { k, s: y, n, sec, land, ...(x ? { fin: 1 } : {}) } : { k, s: y, n, sec, land: x || land }; });
// cap: Finanzierungsbank im Konzern, Schulden und Cashflow sind nicht mit Industriefirmen vergleichbar.
// nodebt: Schulden fehlen in der Quelle ganz oder fast ganz. noebitda: Abschreibungen auf Filmrechte verzerren das EBITDA.
const FLAG = { 'VOW3.DE': 'cap', 'BMW.DE': 'cap', 'MBG.DE': 'cap', CAT: 'cap', DE: 'cap', F: 'cap', GM: 'cap', '7203.T': 'cap', 'RNO.PA': 'cap', 'STLAM.MI': 'cap', 'DTG.DE': 'cap', '8TRA.DE': 'cap', 'P911.DE': 'cap', 'VOLV-B.ST': 'cap', 'SHL.DE': 'nodebt', 'FRA.DE': 'nodebt', NFLX: 'noebitda' };
module.exports = [
  ...L('aktie', 'Deutschland', `
ADS.DE|Adidas|Konsum
AIR.DE|Airbus|Industrie
ALV.DE|Allianz|Finanzen|1
BAS.DE|BASF|Grundstoffe
BAYN.DE|Bayer|Gesundheit
BMW.DE|BMW|Auto
BEI.DE|Beiersdorf|Konsum
BNR.DE|Brenntag|Grundstoffe
CBK.DE|Commerzbank|Finanzen|1
CON.DE|Continental|Auto
DTG.DE|Daimler Truck|Auto
DBK.DE|Deutsche Bank|Finanzen|1
DB1.DE|Deutsche Börse|Finanzen|1
DHL.DE|DHL Group|Industrie
DTE.DE|Deutsche Telekom|Kommunikation
EOAN.DE|E.ON|Versorger
FRE.DE|Fresenius|Gesundheit
FME.DE|Fresenius Medical Care|Gesundheit
G1A.DE|GEA Group|Industrie
HNR1.DE|Hannover Rück|Finanzen|1
HEI.DE|Heidelberg Materials|Grundstoffe
HEN3.DE|Henkel Vz.|Konsum
IFX.DE|Infineon|Technologie
MBG.DE|Mercedes-Benz Group|Auto
MRK.DE|Merck KGaA|Gesundheit
MTX.DE|MTU Aero Engines|Industrie
MUV2.DE|Münchener Rück|Finanzen|1
P911.DE|Porsche AG Vz.|Auto
PAH3.DE|Porsche SE Vz.|Auto|1
QIA.DE|Qiagen|Gesundheit
RHM.DE|Rheinmetall|Industrie
RWE.DE|RWE|Versorger
SAP.DE|SAP|Technologie
SRT3.DE|Sartorius Vz.|Gesundheit
G24.DE|Scout24|Kommunikation
SIE.DE|Siemens|Industrie
ENR.DE|Siemens Energy|Industrie
SHL.DE|Siemens Healthineers|Gesundheit
SY1.DE|Symrise|Grundstoffe
VOW3.DE|Volkswagen Vz.|Auto
VNA.DE|Vonovia|Immobilien
ZAL.DE|Zalando|Konsum
LHA.DE|Lufthansa|Industrie
PUM.DE|Puma|Konsum
BOSS.DE|Hugo Boss|Konsum
TKA.DE|Thyssenkrupp|Industrie
NEM.DE|Nemetschek|Technologie
AIXA.DE|Aixtron|Technologie
EVK.DE|Evonik|Grundstoffe
TLX.DE|Talanx|Finanzen|1
KGX.DE|Kion|Industrie
HAG.DE|Hensoldt|Industrie
8TRA.DE|Traton|Auto
FRA.DE|Fraport|Industrie
EVT.DE|Evotec|Gesundheit
LEG.DE|LEG Immobilien|Immobilien
FNTN.DE|Freenet|Kommunikation
NDX1.DE|Nordex|Energie
DHER.DE|Delivery Hero|Konsum`),
  ...L('aktie', 'USA', `
AAPL|Apple|Technologie
MSFT|Microsoft|Technologie
NVDA|Nvidia|Technologie
GOOGL|Alphabet A|Kommunikation
AMZN|Amazon|Konsum
META|Meta Platforms|Kommunikation
TSLA|Tesla|Auto
AVGO|Broadcom|Technologie
AMD|AMD|Technologie
ORCL|Oracle|Technologie
CRM|Salesforce|Technologie
ADBE|Adobe|Technologie
NFLX|Netflix|Kommunikation
PLTR|Palantir|Technologie
INTC|Intel|Technologie
QCOM|Qualcomm|Technologie
TXN|Texas Instruments|Technologie
MU|Micron|Technologie
AMAT|Applied Materials|Technologie
CSCO|Cisco|Technologie
IBM|IBM|Technologie
NOW|ServiceNow|Technologie
PANW|Palo Alto Networks|Technologie
CRWD|CrowdStrike|Technologie
SNOW|Snowflake|Technologie
UBER|Uber|Technologie
ABNB|Airbnb|Konsum
PYPL|PayPal|Finanzen
COIN|Coinbase|Finanzen|1
MSTR|Strategy|Technologie
JPM|JPMorgan Chase|Finanzen|1
BAC|Bank of America|Finanzen|1
GS|Goldman Sachs|Finanzen|1
MS|Morgan Stanley|Finanzen|1
WFC|Wells Fargo|Finanzen|1
BLK|BlackRock|Finanzen
AXP|American Express|Finanzen|1
V|Visa A|Finanzen
MA|Mastercard A|Finanzen
JNJ|Johnson & Johnson|Gesundheit
LLY|Eli Lilly|Gesundheit
PFE|Pfizer|Gesundheit
MRK|Merck & Co.|Gesundheit
ABBV|AbbVie|Gesundheit
AMGN|Amgen|Gesundheit
MRNA|Moderna|Gesundheit
TMO|Thermo Fisher|Gesundheit
ISRG|Intuitive Surgical|Gesundheit
UNH|UnitedHealth|Gesundheit
PG|Procter & Gamble|Konsum
KO|Coca-Cola|Konsum
PEP|PepsiCo|Konsum
MCD|McDonald's|Konsum
SBUX|Starbucks|Konsum
WMT|Walmart|Konsum
COST|Costco|Konsum
HD|Home Depot|Konsum
NKE|Nike B|Konsum
PM|Philip Morris|Konsum
DIS|Walt Disney|Kommunikation
T|AT&T|Kommunikation
VZ|Verizon|Kommunikation
XOM|ExxonMobil|Energie
CVX|Chevron|Energie
OXY|Occidental|Energie
FSLR|First Solar|Energie
NEE|NextEra Energy|Versorger
CAT|Caterpillar|Industrie
DE|Deere|Industrie
BA|Boeing|Industrie
GE|GE Aerospace|Industrie
LMT|Lockheed Martin|Industrie
RTX|RTX|Industrie
UPS|UPS|Industrie
F|Ford|Auto
GM|General Motors|Auto
RIVN|Rivian|Auto
NEM|Newmont|Grundstoffe
FCX|Freeport-McMoRan|Grundstoffe
LIN|Linde|Grundstoffe
O|Realty Income|Immobilien
PLD|Prologis|Immobilien`),
  ...L('aktie', 'Niederlande', 'ASML.AS|ASML|Technologie\nADYEN.AS|Adyen|Finanzen|1\nINGA.AS|ING|Finanzen|1\nPHIA.AS|Philips|Gesundheit\nHEIA.AS|Heineken|Konsum'),
  ...L('aktie', 'Frankreich', `
MC.PA|LVMH|Konsum
OR.PA|L'Oréal|Konsum
RMS.PA|Hermès|Konsum
KER.PA|Kering|Konsum
TTE.PA|TotalEnergies|Energie
SAN.PA|Sanofi|Gesundheit
SU.PA|Schneider Electric|Industrie
SAF.PA|Safran|Industrie
AI.PA|Air Liquide|Grundstoffe
BNP.PA|BNP Paribas|Finanzen|1
CS.PA|AXA|Finanzen|1
RNO.PA|Renault|Auto`),
  ...L('aktie', 'Schweiz', 'NESN.SW|Nestlé|Konsum\nNOVN.SW|Novartis|Gesundheit\nRO.SW|Roche I|Gesundheit\nUBSG.SW|UBS|Finanzen|1\nZURN.SW|Zurich Insurance|Finanzen|1\nABBN.SW|ABB|Industrie\nCFR.SW|Richemont|Konsum'),
  ...L('aktie', 'Großbritannien', 'SHEL.L|Shell|Energie\nBP.L|BP|Energie\nAZN.L|AstraZeneca|Gesundheit\nHSBA.L|HSBC|Finanzen|1\nULVR.L|Unilever|Konsum\nRR.L|Rolls-Royce|Industrie\nRIO.L|Rio Tinto|Grundstoffe\nBATS.L|British American Tobacco|Konsum'),
  ...L('aktie', 'Italien', 'ENEL.MI|Enel|Versorger\nUCG.MI|UniCredit|Finanzen|1\nRACE.MI|Ferrari|Auto\nSTLAM.MI|Stellantis|Auto'),
  ...L('aktie', 'Spanien', 'ITX.MC|Inditex|Konsum\nSAN.MC|Banco Santander|Finanzen|1\nIBE.MC|Iberdrola|Versorger'),
  ...L('aktie', 'Österreich', 'EBS.VI|Erste Group|Finanzen|1\nOMV.VI|OMV|Energie\nVER.VI|Verbund|Versorger'),
  ...L('aktie', 'Dänemark', 'NOVO-B.CO|Novo Nordisk B|Gesundheit\nVWS.CO|Vestas|Energie\nDSV.CO|DSV|Industrie'),
  ...L('aktie', 'Schweden', 'VOLV-B.ST|Volvo B|Industrie\nSAAB-B.ST|Saab B|Industrie'),
  ...L('aktie', 'Norwegen', 'EQNR.OL|Equinor|Energie'),
  ...L('aktie', 'Japan', '7203.T|Toyota|Auto\n6758.T|Sony|Technologie\n7974.T|Nintendo|Kommunikation'),
  ...L('aktie', 'Kanada', 'SHOP|Shopify|Technologie'),
  ...L('aktie', 'China', '0700.HK|Tencent|Kommunikation\n9988.HK|Alibaba|Konsum\n1211.HK|BYD|Auto\n1810.HK|Xiaomi|Technologie'),
  ...L('aktie', 'Taiwan', '2330.TW|TSMC|Technologie'),
  ...L('aktie', 'USA', `
BRK-B|Berkshire Hathaway B|Finanzen|1
SPCX|SpaceX|Industrie
HOOD|Robinhood|Finanzen|1
RKLB|Rocket Lab|Industrie
MRVL|Marvell|Technologie
SMCI|Super Micro Computer|Technologie
DELL|Dell|Technologie
LRCX|Lam Research|Technologie
ANET|Arista Networks|Technologie
GEV|GE Vernova|Industrie
BKNG|Booking|Konsum
MMM|3M|Industrie
MO|Altria|Konsum
C|Citigroup|Finanzen|1`),
  ...L('aktie', 'Deutschland', `
TUI1.DE|TUI|Konsum
R3NK.DE|Renk|Industrie
TKMS.DE|TKMS|Industrie
DEZ.DE|Deutz|Industrie
BC8.DE|Bechtle|Technologie
NDA.DE|Aurubis|Grundstoffe
SDF.DE|K+S|Grundstoffe
LXS.DE|Lanxess|Grundstoffe
WCH.DE|Wacker Chemie|Grundstoffe
SZG.DE|Salzgitter|Grundstoffe
EVD.DE|CTS Eventim|Kommunikation
SIX2.DE|Sixt|Industrie
HFG.DE|HelloFresh|Konsum
SMHN.DE|Süss Microtec|Technologie
JEN.DE|Jenoptik|Technologie
UTDI.DE|United Internet|Kommunikation`),
  ...L('aktie', 'Niederlande', 'BESI.AS|BE Semiconductor|Technologie\nPRX.AS|Prosus|Konsum'),
  ...L('aktie', 'Frankreich', 'STMPA.PA|STMicroelectronics|Technologie\nEL.PA|EssilorLuxottica|Gesundheit\nHO.PA|Thales|Industrie'),
  ...L('aktie', 'Italien', 'LDO.MI|Leonardo|Industrie'),
  ...L('aktie', 'Finnland', 'NOKIA.HE|Nokia|Technologie'),
  ...L('aktie', 'Norwegen', 'KOG.OL|Kongsberg|Industrie'),
  ...L('aktie', 'Schweden', 'SPOT|Spotify|Kommunikation'),
  ...L('aktie', 'Großbritannien', 'ARM|Arm Holdings|Technologie'),
  ...L('aktie', 'Argentinien', 'MELI|MercadoLibre|Konsum'),
  ...L('aktie', 'China', 'PDD|PDD Holdings (Temu)|Konsum'),
  ...L('aktie', 'Kanada', 'B|Barrick Mining|Grundstoffe\nCCJ|Cameco|Energie'),
  ...L('etf', '', `
SPYI.DE|SPDR MSCI ACWI IMI|Aktien Welt
WEBN.DE|Amundi Prime All Country World|Aktien Welt
IUSQ.DE|iShares MSCI ACWI|Aktien Welt
XDWD.DE|Xtrackers MSCI World|Aktien Welt
VUSA.DE|Vanguard S&P 500 (aussch.)|Aktien Region|USA
EXXT.DE|iShares Nasdaq-100 (DE)|Aktien Region|USA
VVSM.DE|VanEck Semiconductor UCITS|Branche
XAIX.DE|Xtrackers KI & Big Data|Thema
TDIV.AS|VanEck Developed Markets Dividend Leaders|Dividenden
XEON.DE|Xtrackers EUR Overnight Rate Swap|Geldmarkt|Europa
PPFB.DE|iShares Physical Gold (ETC)|Rohstoffe
EUNL.DE|iShares Core MSCI World|Aktien Welt
VWCE.DE|Vanguard FTSE All-World (thes.)|Aktien Welt
VGWL.DE|Vanguard FTSE All-World (aussch.)|Aktien Welt
IS3N.DE|iShares Core MSCI EM IMI|Aktien Welt|Schwellenländer
IUSN.DE|iShares MSCI World Small Cap|Aktien Welt
SXR8.DE|iShares Core S&P 500|Aktien Region|USA
SXRV.DE|iShares Nasdaq 100|Aktien Region|USA
EXS1.DE|iShares Core DAX|Aktien Region|Deutschland
EXSA.DE|iShares STOXX Europe 600|Aktien Region|Europa
EXW1.DE|iShares EURO STOXX 50|Aktien Region|Europa
SPY|SPDR S&P 500|Aktien Region|USA
QQQ|Invesco QQQ|Aktien Region|USA
IWM|iShares Russell 2000|Aktien Region|USA
EWJ|iShares MSCI Japan|Aktien Region|Japan
INDA|iShares MSCI India|Aktien Region|Indien
MCHI|iShares MSCI China|Aktien Region|China
XLK|Technology Select Sector|Branche|USA
XLF|Financial Select Sector|Branche|USA
XLV|Health Care Select Sector|Branche|USA
XLE|Energy Select Sector|Branche|USA
SMH|VanEck Semiconductor|Branche|USA
QDVE.DE|iShares S&P 500 IT|Branche|USA
ISPA.DE|iShares STOXX Global Select Dividend 100|Dividenden
VHYL.AS|Vanguard FTSE All-World High Dividend|Dividenden
SCHD|Schwab US Dividend Equity|Dividenden|USA
ICLN|iShares Global Clean Energy|Thema
ARKK|ARK Innovation|Thema|USA
CIBR|First Trust Cybersecurity|Thema
EUNA.DE|iShares Core Global Aggregate Bond|Anleihen
EUNH.DE|iShares Core Euro Government Bond|Anleihen|Europa
TLT|iShares 20+ Year Treasury|Anleihen|USA
SHY|iShares 1-3 Year Treasury|Anleihen|USA
LQD|iShares Investment Grade Corporate|Anleihen|USA
HYG|iShares High Yield Corporate|Anleihen|USA
4GLD.DE|Xetra-Gold (ETC)|Rohstoffe
GLD|SPDR Gold Shares|Rohstoffe
SLV|iShares Silver Trust|Rohstoffe
IBIT|iShares Bitcoin Trust|Krypto
VNQ|Vanguard Real Estate|Immobilien|USA`),
  ...L('index', '', `
^GDAXI|DAX|Europa|Deutschland
^MDAXI|MDAX|Europa|Deutschland
^SDAXI|SDAX|Europa|Deutschland
^TECDAX|TecDAX|Europa|Deutschland
^STOXX50E|EURO STOXX 50|Europa|Europa
^STOXX|STOXX Europe 600|Europa|Europa
^FTSE|FTSE 100|Europa|Großbritannien
^FCHI|CAC 40|Europa|Frankreich
^SSMI|SMI|Europa|Schweiz
^ATX|ATX|Europa|Österreich
^GSPC|S&P 500|Amerika|USA
^IXIC|Nasdaq Composite|Amerika|USA
^NDX|Nasdaq 100|Amerika|USA
^DJI|Dow Jones|Amerika|USA
^RUT|Russell 2000|Amerika|USA
^BVSP|Bovespa|Amerika|Brasilien
^N225|Nikkei 225|Asien|Japan
^HSI|Hang Seng|Asien|Hongkong
000001.SS|Shanghai Composite|Asien|China
^KS11|KOSPI|Asien|Südkorea
^NSEI|Nifty 50|Asien|Indien
^AXJO|S&P/ASX 200|Asien|Australien
^SOX|PHLX Halbleiter|Amerika|USA
^VIX|VIX (erwartete Schwankung S&P 500)|Volatilität|USA`),
  ...L('rohstoff', '', `
GC=F|Gold|Edelmetalle
SI=F|Silber|Edelmetalle
PL=F|Platin|Edelmetalle
PA=F|Palladium|Edelmetalle
HG=F|Kupfer|Industriemetalle
ALI=F|Aluminium|Industriemetalle
BZ=F|Öl Brent|Energie
CL=F|Öl WTI|Energie
NG=F|Erdgas (USA)|Energie
TTF=F|Erdgas Europa (TTF)|Energie
ZW=F|Weizen|Agrar
ZC=F|Mais|Agrar
ZS=F|Sojabohnen|Agrar
KC=F|Kaffee|Agrar
SB=F|Zucker|Agrar
CT=F|Baumwolle|Agrar`),
  ...L('devise', '', `
EURUSD=X|Euro / US-Dollar|Hauptwährungen
EURGBP=X|Euro / Britisches Pfund|Hauptwährungen
EURCHF=X|Euro / Schweizer Franken|Hauptwährungen
EURJPY=X|Euro / Japanischer Yen|Hauptwährungen
GBPUSD=X|Britisches Pfund / US-Dollar|Hauptwährungen
USDJPY=X|US-Dollar / Japanischer Yen|Hauptwährungen
USDCHF=X|US-Dollar / Schweizer Franken|Hauptwährungen
EURSEK=X|Euro / Schwedische Krone|Weitere
EURNOK=X|Euro / Norwegische Krone|Weitere
EURDKK=X|Euro / Dänische Krone|Weitere
EURPLN=X|Euro / Polnischer Zloty|Weitere
EURTRY=X|Euro / Türkische Lira|Weitere
EURCNY=X|Euro / Chinesischer Yuan|Weitere
EURAUD=X|Euro / Australischer Dollar|Weitere
EURCAD=X|Euro / Kanadischer Dollar|Weitere
DX-Y.NYB|US-Dollar-Index|Index`),
  ...L('krypto', '', `
BTC-EUR|Bitcoin|Große Coins
ETH-EUR|Ethereum|Große Coins
XRP-EUR|XRP|Große Coins
BNB-EUR|BNB|Große Coins
SOL-EUR|Solana|Große Coins
DOGE-EUR|Dogecoin|Weitere
ADA-EUR|Cardano|Weitere
TRX-EUR|Tron|Weitere
AVAX-EUR|Avalanche|Weitere
LINK-EUR|Chainlink|Weitere
DOT-EUR|Polkadot|Weitere
LTC-EUR|Litecoin|Weitere
BCH-EUR|Bitcoin Cash|Weitere
XLM-EUR|Stellar|Weitere`),
  ...L('zins', '', `
^IRX|USA 13 Wochen|Staatsanleihen|USA
^FVX|USA 5 Jahre|Staatsanleihen|USA
^TNX|USA 10 Jahre|Staatsanleihen|USA
^TYX|USA 30 Jahre|Staatsanleihen|USA`)
].map(x => FLAG[x.s] ? { ...x, [FLAG[x.s]]: 1 } : x);
