// Mock oficial de AsyncStorage para probar el store sin dispositivo
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);
