export type Quote = {
  id: string;
  text: string;
  author: string | null;
  category: "disciplina" | "animo" | "calma" | "exito" | "gratitud";
  lang: "es";
};