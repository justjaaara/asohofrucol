-- Usuario de ingreso y zonas múltiples
ALTER TABLE "Profesionales" ADD COLUMN "usuario" TEXT;
ALTER TABLE "Profesionales" ADD COLUMN "zonas" TEXT[] DEFAULT ARRAY[]::TEXT[];

UPDATE "Profesionales"
SET "usuario" = NULLIF(lower(split_part(btrim("correo"), '@', 1)), '')
WHERE "correo" IS NOT NULL;

CREATE UNIQUE INDEX "Profesionales_usuario_key" ON "Profesionales"("usuario");

-- En algunas bases falta esta columna aunque la migración inicial la incluye.
ALTER TABLE "Maraton" ADD COLUMN IF NOT EXISTS "idProfesionalRecaudador" BIGINT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Maraton_idProfesionalRecaudador_fkey') THEN
    ALTER TABLE "Maraton" ADD CONSTRAINT "Maraton_idProfesionalRecaudador_fkey"
      FOREIGN KEY ("idProfesionalRecaudador") REFERENCES "Profesionales"("documento")
      ON DELETE NO ACTION ON UPDATE NO ACTION;
  END IF;
END $$;
