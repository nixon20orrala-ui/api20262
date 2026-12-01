import { Router } from "express";
import { verificarToken } from "../middlewares/authJwt.js";
import {
  getPedidos,
  getPedidoXID,
  postPedido,
} from "../controladores/PedidosCtrl.js";

const router = Router();

router.use("/pedidos", verificarToken);

router.get("/pedidos", getPedidos);
router.get("/pedidos/:id", getPedidoXID);
router.post("/pedidos", postPedido);

export default router;
