export type OccasionId =
  | "anio-nuevo"
  | "amor-amistad"
  | "dia-mujer"
  | "primavera"
  | "dia-nino"
  | "dia-madres"
  | "dia-maestro"
  | "dia-padre"
  | "fiestas-patrias"
  | "dia-muertos"
  | "navidad"
  | "fin-de-anio";

export type Quote = {
  id: string;
  text: string;
  author: string | null;
  category: "disciplina" | "animo" | "calma" | "exito" | "gratitud";
  lang: "es";
  occasion?: OccasionId; // solo las frases de festividades
};
