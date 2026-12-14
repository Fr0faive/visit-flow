import type { INestApplication } from "@nestjs/common";
import cookieParser from "cookie-parser";

export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix("api");
  app.use(cookieParser());
  app.enableCors({
    origin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
    credentials: true,
  });
}
