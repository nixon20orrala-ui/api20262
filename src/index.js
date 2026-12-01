import app from "./app.js";
import { PORT } from "./config.js";

app.listen(PORT, () => {
  console.log("El servidor está corriendo en el puerto", PORT);
});