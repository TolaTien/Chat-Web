import messageRouters from "./message.routes";
import userRouters from "./user.routes";

import { Router } from "express";

const apiRouter: Router = Router();

apiRouter.use("/api", userRouters)
apiRouter.use("/api", messageRouters)

export default apiRouter