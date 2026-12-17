DO $$
DECLARE old_permission RECORD; canonical_id TEXT;
BEGIN
 FOR old_permission IN SELECT "id", "name" FROM "Permission" WHERE "name" LIKE '%.update' LOOP
  SELECT "id" INTO canonical_id FROM "Permission" WHERE "name" = regexp_replace(old_permission."name", '\.update$', '.edit');
  IF canonical_id IS NULL THEN
   UPDATE "Permission" SET "name" = regexp_replace(old_permission."name", '\.update$', '.edit') WHERE "id" = old_permission."id";
  ELSE
   INSERT INTO "_RolePermissions" ("A","B")
    SELECT canonical_id,"B" FROM "_RolePermissions" WHERE "A" = old_permission."id" ON CONFLICT DO NOTHING;
   DELETE FROM "_RolePermissions" WHERE "A" = old_permission."id";
   DELETE FROM "Permission" WHERE "id" = old_permission."id";
  END IF;
 END LOOP;
END $$;
