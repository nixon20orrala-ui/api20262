import express from "express";
import cors from "cors";
 
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


//importar las rutas 
import clientesRoutes from './routes/clientes.routes.js';
import productosRoutes from "./routes/productos.routes.js";
import pedidosRoutes from "./routes/pedidos.routes.js";
import LoginRoutes from "./routes/Login.routes.js";

//fin rutas
const app = express();
app.use(express.json());


//permisos 
const corsOptions = {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
};
app.use(cors(corsOptions));


// Hacer pública la carpeta uploads (antes de las rutas)
const uploadsPath = path.resolve(__dirname, '../uploads');

console.log('Carpeta uploads expuesta:'+__dirname, uploadsPath);
//app.use('/uploads', express.static(uploadsPath));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// //indicar las rutas
// app.use('/api', clientesRoutes);
// app.use("/api", productosRoutes);
// app.use("/api", pedidosRoutes);
// app.use("/api", LoginRoutes);
// app.use((req, res, next) => {
//     res.status(404).json({
//         message: "Endpoint not found"
//     });

// }  
// )
// export default app; 
//indicar las rutas
app.use('/api', clientesRoutes);
app.use("/api", productosRoutes);
app.use("/api", pedidosRoutes);
app.use("/api", LoginRoutes);

// Ruta raíz para comprobar que el API está activo
app.get("/", (req, res) => {
  res.json({ status: "ok", service: "API20262" });
});

app.use((req, res, next) => {
  res.status(404).json({
    message: "Endpoint not found"
  });
}
);

export default app;