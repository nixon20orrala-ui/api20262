import { Router } from "express";
import { verificarToken } from "../middlewares/authJwt.js";
import upload from "../middlewares/upload.js";
import {
  getProductos,
  getProductoXID,
  postProducto,
  putProducto,
  patchProducto,
  deleteProducto,
} from "../controladores/ProductosCtrl.js";

const router = Router();

router.use("/productos", verificarToken);

router.get("/productos", getProductos);
router.get("/productos/:id", getProductoXID);
router.post("/productos", upload.single("prod_imagen"), postProducto);
router.put("/productos/:id", upload.single("prod_imagen"), putProducto);
router.patch("/productos/:id", patchProducto);
router.delete("/productos/:id", deleteProducto);

export default router;