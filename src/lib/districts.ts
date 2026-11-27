import type { Restaurant } from "./types";

/** Every municipality (concelho) of Portugal, grouped by district. */
const DISTRICTS: Record<string, string> = {
  Aveiro: "Águeda,Albergaria-a-Velha,Anadia,Arouca,Aveiro,Castelo de Paiva,Espinho,Estarreja,Ílhavo,Mealhada,Murtosa,Oliveira de Azeméis,Oliveira do Bairro,Ovar,Santa Maria da Feira,São João da Madeira,Sever do Vouga,Vagos,Vale de Cambra",
  Beja: "Aljustrel,Almodôvar,Alvito,Barrancos,Beja,Castro Verde,Cuba,Ferreira do Alentejo,Mértola,Moura,Odemira,Ourique,Serpa,Vidigueira",
  Braga: "Amares,Barcelos,Braga,Cabeceiras de Basto,Celorico de Basto,Esposende,Fafe,Guimarães,Póvoa de Lanhoso,Terras de Bouro,Vieira do Minho,Vila Nova de Famalicão,Vila Verde,Vizela",
  Bragança: "Alfândega da Fé,Bragança,Carrazeda de Ansiães,Freixo de Espada à Cinta,Macedo de Cavaleiros,Miranda do Douro,Mirandela,Mogadouro,Torre de Moncorvo,Vila Flor,Vimioso,Vinhais",
  "Castelo Branco": "Belmonte,Castelo Branco,Covilhã,Fundão,Idanha-a-Nova,Oleiros,Penamacor,Proença-a-Nova,Sertã,Vila de Rei,Vila Velha de Ródão",
  Coimbra: "Arganil,Cantanhede,Coimbra,Condeixa-a-Nova,Figueira da Foz,Góis,Lousã,Mira,Miranda do Corvo,Montemor-o-Velho,Oliveira do Hospital,Pampilhosa da Serra,Penacova,Penela,Soure,Tábua,Vila Nova de Poiares",
  Évora: "Alandroal,Arraiolos,Borba,Estremoz,Évora,Montemor-o-Novo,Mora,Mourão,Portel,Redondo,Reguengos de Monsaraz,Vendas Novas,Viana do Alentejo,Vila Viçosa",
  Faro: "Albufeira,Alcoutim,Aljezur,Castro Marim,Faro,Lagoa,Lagos,Loulé,Monchique,Olhão,Portimão,São Brás de Alportel,Silves,Tavira,Vila do Bispo,Vila Real de Santo António",
  Guarda: "Aguiar da Beira,Almeida,Celorico da Beira,Figueira de Castelo Rodrigo,Fornos de Algodres,Gouveia,Guarda,Manteigas,Mêda,Pinhel,Sabugal,Seia,Trancoso,Vila Nova de Foz Côa",
  Leiria: "Alcobaça,Alvaiázere,Ansião,Batalha,Bombarral,Caldas da Rainha,Castanheira de Pera,Figueiró dos Vinhos,Leiria,Marinha Grande,Nazaré,Óbidos,Pedrógão Grande,Peniche,Pombal,Porto de Mós",
  Lisboa: "Alenquer,Amadora,Arruda dos Vinhos,Azambuja,Cadaval,Cascais,Lisboa,Loures,Lourinhã,Mafra,Odivelas,Oeiras,Sintra,Sobral de Monte Agraço,Torres Vedras,Vila Franca de Xira",
  Portalegre: "Alter do Chão,Arronches,Avis,Campo Maior,Castelo de Vide,Crato,Elvas,Fronteira,Gavião,Marvão,Monforte,Nisa,Ponte de Sor,Portalegre,Sousel",
  Porto: "Amarante,Baião,Felgueiras,Gondomar,Lousada,Maia,Marco de Canaveses,Matosinhos,Paços de Ferreira,Paredes,Penafiel,Porto,Póvoa de Varzim,Santo Tirso,Trofa,Valongo,Vila do Conde,Vila Nova de Gaia",
  Santarém: "Abrantes,Alcanena,Almeirim,Alpiarça,Benavente,Cartaxo,Chamusca,Constância,Coruche,Entroncamento,Ferreira do Zêzere,Golegã,Mação,Ourém,Rio Maior,Salvaterra de Magos,Santarém,Sardoal,Tomar,Torres Novas,Vila Nova da Barquinha",
  Setúbal: "Alcácer do Sal,Alcochete,Almada,Barreiro,Grândola,Moita,Montijo,Palmela,Santiago do Cacém,Seixal,Sesimbra,Setúbal,Sines",
  "Viana do Castelo": "Arcos de Valdevez,Caminha,Melgaço,Monção,Paredes de Coura,Ponte da Barca,Ponte de Lima,Valença,Viana do Castelo,Vila Nova de Cerveira",
  "Vila Real": "Alijó,Boticas,Chaves,Mesão Frio,Mondim de Basto,Montalegre,Murça,Peso da Régua,Ribeira de Pena,Sabrosa,Santa Marta de Penaguião,Valpaços,Vila Pouca de Aguiar,Vila Real",
  Viseu: "Armamar,Carregal do Sal,Castro Daire,Cinfães,Lamego,Mangualde,Moimenta da Beira,Mortágua,Nelas,Oliveira de Frades,Penalva do Castelo,Penedono,Resende,Santa Comba Dão,São João da Pesqueira,São Pedro do Sul,Sátão,Sernancelhe,Tabuaço,Tarouca,Tondela,Vila Nova de Paiva,Viseu,Vouzela",
  Madeira: "Calheta,Câmara de Lobos,Funchal,Machico,Ponta do Sol,Porto Moniz,Porto Santo,Ribeira Brava,Santa Cruz,Santana,São Vicente",
  Açores: "Angra do Heroísmo,Calheta de São Jorge,Corvo,Horta,Lagoa (Açores),Lajes das Flores,Lajes do Pico,Madalena,Nordeste,Ponta Delgada,Povoação,Praia da Vitória,Ribeira Grande,Santa Cruz da Graciosa,Santa Cruz das Flores,São Roque do Pico,Velas,Vila do Porto,Vila Franca do Campo,Vila do Porto",
};

/** Well-known places that are not municipalities, mapped to the one they belong to. */
const PLACES: Record<string, string> = {
  "São Félix da Marinha": "Vila Nova de Gaia", Canidelo: "Vila Nova de Gaia", Valadares: "Vila Nova de Gaia", "Ponte do Rol": "Torres Vedras", Ferrel: "Peniche", Malveira: "Mafra", "A dos Cunhados": "Torres Vedras", "Santa Cruz": "Torres Vedras", Benedita: "Alcobaça", "Évora de Alcobaça": "Alcobaça",
  Aljubarrota: "Alcobaça", "Salir do Porto": "Caldas da Rainha", "Santa Catarina": "Caldas da Rainha", "Serra d'El Rei": "Peniche",
  "Atouguia da Baleia": "Peniche", "São Pedro de Moel": "Marinha Grande", "Vieira de Leiria": "Marinha Grande", Famalicão: "Nazaré",
  Sobral: "Sobral de Monte Agraço", "Ponte de Lima": "Ponte de Lima", Amoreira: "Óbidos", "Praia d'El Rey": "Óbidos", "Foz do Arelho": "Caldas da Rainha", "São Martinho do Porto": "Alcobaça",
  Baleal: "Peniche", Ericeira: "Mafra", Cascais: "Cascais", Estoril: "Cascais", Carcavelos: "Cascais", Queluz: "Sintra",
  Algés: "Oeiras", "Vila Nova de Gaia": "Vila Nova de Gaia", Tróia: "Grândola", Comporta: "Grândola", Sagres: "Vila do Bispo",
  Carvoeiro: "Lagoa", Albufeira: "Albufeira", Quarteira: "Loulé", Vilamoura: "Loulé", Almancil: "Loulé", Sintra: "Sintra",
  Fátima: "Ourém", "Costa Nova": "Ílhavo", Gafanha: "Ílhavo", Cacilhas: "Almada", Parede: "Cascais", Cartaxo: "Cartaxo",
};

const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();

const byPlace = new Map<string, string>();
for (const [district, list] of Object.entries(DISTRICTS)) {
  for (const m of list.split(",")) byPlace.set(norm(m.replace(/ \(Açores\)$/, "")), district);
}
for (const [place, muni] of Object.entries(PLACES)) {
  const d = byPlace.get(norm(muni));
  if (d && !byPlace.has(norm(place))) byPlace.set(norm(place), d);
}

export const OTHER = "Other";

/** First four digits of a postcode, for the Oeste area: used when the town name is not recognised. */
const POSTCODES: Record<string, string> = {
  "2450": "Nazaré", "2460": "Alcobaça", "2475": "Alcobaça", "2480": "Porto de Mós", "2500": "Caldas da Rainha", "2504": "Caldas da Rainha",
  "2510": "Óbidos", "2520": "Peniche", "2530": "Lourinhã", "2540": "Bombarral", "2550": "Cadaval", "2560": "Torres Vedras",
  "2565": "Torres Vedras", "2580": "Alenquer", "2590": "Sobral de Monte Agraço", "2640": "Mafra", "2655": "Mafra", "2665": "Mafra",
};

/** The district of a restaurant: from its town, then any part of its address. "Other" if unknown. */
export function districtOf(r: Pick<Restaurant, "town" | "address">): string {
  const parts = [r.town, ...r.address.split(",")].map((p) => norm(p.replace(/\d{4}(-\d{3})?/g, "")));
  for (const p of parts) if (p && byPlace.has(p)) return byPlace.get(p)!;
  // Fall back to a whole-word match of any known place inside the text.
  const text = " " + parts.join(" , ") + " ";
  let best = "";
  for (const k of byPlace.keys()) if (k.length > best.length && text.includes(" " + k + " ")) best = k;
  if (best) return byPlace.get(best)!;
  const pc = r.address.match(/\b(\d{4})-\d{3}\b/)?.[1];
  return (pc && byPlace.get(norm(POSTCODES[pc] || ""))) || OTHER;
}
