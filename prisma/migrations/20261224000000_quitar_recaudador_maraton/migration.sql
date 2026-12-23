-- 20261223000000_usuario_zonas volvió a crear esta columna, que ya se había
-- eliminado en 20260831000000_drop_maraton_recaudador.
ALTER TABLE "Maraton" DROP CONSTRAINT IF EXISTS "Maraton_idProfesionalRecaudador_fkey";
ALTER TABLE "Maraton" DROP COLUMN IF EXISTS "idProfesionalRecaudador";
