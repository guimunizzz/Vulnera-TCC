import { Router } from "express";
import { makeNotificationController } from "../factories/notification.factory";
import { makeEmailDigestController } from "../factories/email-digest.factory";
import { authRateLimitMiddleware } from "../middlewares/rate-limit.middleware";

const router = Router();
const controller = makeNotificationController();
const emailDigest = makeEmailDigestController();

router.use(authRateLimitMiddleware);

router.post("/register-push", (req, res) => controller.registerPush(req, res));

// Central in-app (ADR-053). Rotas literais antes de "/:id" (A5).
router.get("/", (req, res) => controller.list(req, res));
router.get("/unread-count", (req, res) => controller.unreadCount(req, res));
// Resumo por e-mail opt-in (TI-FUT-02/FILA-FUT-02): preferência do próprio usuário.
router.get("/email-digest", (req, res) => emailDigest.get(req, res));
router.put("/email-digest", (req, res) => emailDigest.set(req, res));
router.post("/read-all", (req, res) => controller.markAllRead(req, res));
router.post("/:id/read", (req, res) => controller.markRead(req, res));

export { router as notificationRoutes };
