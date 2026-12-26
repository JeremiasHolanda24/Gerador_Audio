// Ponto único de entrada do Firebase, carregado sob demanda (import dinâmico).
export { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
export { auth, googleProvider } from "../firebase";
export * from "./cloudLibrary";
