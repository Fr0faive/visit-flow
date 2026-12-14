import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
  type INestApplication,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import * as argon2 from "argon2";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type {
  ActivityDto,
  CreateActivityInput,
  EntityOption,
  ListActivitiesQuery,
  ListActivitiesResponse,
  ListEntitiesQuery,
  LoginInput,
  SalesOption,
  UpdateActivityInput,
  UserDto,
} from "@visit-flow/shared";
import { ActivitiesService } from "../src/activities/activities.service";
import { AppModule } from "../src/app.module";
import { configureApp } from "../src/app.setup";
import { AuthService } from "../src/auth/auth.service";
import { DB } from "../src/db/db.module";
import { deduplicateEntities } from "../src/entities/entities.dedup";
import { EntitiesService } from "../src/entities/entities.service";
import { UsersService } from "../src/users/users.service";

interface InMemoryUser extends UserDto {
  passwordHash: string;
}

interface InMemoryMasterEntity {
  id: string;
  name: string;
  type: string;
  segment: "B2G" | "B2B";
  region: string;
  archivedAt?: Date | null;
}

describe("Visit Flow API (e2e)", () => {
  let app: INestApplication;
  let jwtService: JwtService;

  const adminId = "00000000-0000-4000-8000-000000000001";
  const sales1Id = "00000000-0000-4000-8000-000000000002";
  const sales2Id = "00000000-0000-4000-8000-000000000003";

  let usersStore: InMemoryUser[] = [];
  let masterEntitiesStore: InMemoryMasterEntity[] = [];
  let activitiesStore: ActivityDto[] = [];
  let seq = 10;

  const resetStore = async () => {
    const hash = await argon2.hash("demo1234");
    usersStore = [
      {
        id: adminId,
        name: "Admin Operasional",
        email: "admin@demo.test",
        role: "ADMIN",
        passwordHash: hash,
      },
      {
        id: sales1Id,
        name: "Raka Pratama",
        email: "sales1@demo.test",
        role: "SALES",
        passwordHash: hash,
      },
      {
        id: sales2Id,
        name: "Nadia Kusuma",
        email: "sales2@demo.test",
        role: "SALES",
        passwordHash: hash,
      },
    ];

    masterEntitiesStore = [
      {
        id: "ent-001",
        name: "Melati",
        type: "Instansi",
        segment: "B2G",
        region: "Jakarta Pusat",
      },
      {
        id: "ent-002",
        name: "Melati",
        type: "Perusahaan",
        segment: "B2B",
        region: "Jakarta Selatan",
        archivedAt: null,
      },
      {
        id: "ent-003",
        name: "Harapan Jaya",
        type: "Instansi",
        segment: "B2G",
        region: "Bogor",
        archivedAt: new Date("2026-12-01T00:00:00.000Z"),
      },
    ];

    activitiesStore = [
      {
        id: "11111111-1111-4111-8111-111111111101",
        entityId: "ent-001",
        entityName: "Melati",
        entityType: "Instansi",
        region: "Jakarta Pusat",
        segment: "B2G",
        visitDate: "2026-12-10",
        status: "NOT_VISITED",
        salesId: sales1Id,
        salesName: "Raka Pratama",
        visitedAt: null,
      },
      {
        id: "11111111-1111-4111-8111-111111111102",
        entityId: "ent-002",
        entityName: "Melati",
        entityType: "Perusahaan",
        region: "Jakarta Selatan",
        segment: "B2B",
        visitDate: "2026-12-12",
        status: "VISITED",
        salesId: sales1Id,
        salesName: "Raka Pratama",
        visitedAt: "2026-12-12T08:00:00.000Z",
      },
      {
        id: "11111111-1111-4111-8111-111111111103",
        entityId: "ent-003",
        entityName: "Harapan Jaya",
        entityType: "Instansi",
        region: "Bogor",
        segment: "B2G",
        visitDate: "2026-12-14",
        status: "NOT_VISITED",
        salesId: sales2Id,
        salesName: "Nadia Kusuma",
        visitedAt: null,
      },
      {
        id: "11111111-1111-4111-8111-111111111104",
        entityId: "ent-003",
        entityName: "harapan jaya",
        entityType: "Instansi",
        region: "Bogor",
        segment: "B2G",
        visitDate: "2026-12-15",
        status: "VISITED",
        salesId: sales2Id,
        salesName: "Nadia Kusuma",
        visitedAt: "2026-12-15T09:00:00.000Z",
      },
    ];
  };

  beforeAll(async () => {
    process.env.JWT_SECRET = "test-secret-key-minimum-32-characters-long";

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DB)
      .useValue({})
      .overrideProvider(AuthService)
      .useFactory({
        inject: [JwtService],
        factory: (jwt: JwtService) => {
          jwtService = jwt;
          return {
            async login(input: LoginInput) {
              const found = usersStore.find(
                (u) => u.email === input.email.trim().toLowerCase(),
              );
              if (!found) {
                throw new UnauthorizedException("Email atau password salah");
              }
              const ok = await argon2.verify(found.passwordHash, input.password);
              if (!ok) {
                throw new UnauthorizedException("Email atau password salah");
              }
              const user: UserDto = {
                id: found.id,
                name: found.name,
                email: found.email,
                role: found.role,
              };
              const token = await jwt.signAsync({
                sub: user.id,
                email: user.email,
                role: user.role,
              });
              return { user, token, refreshToken: `refresh-${user.id}` };
            },
            async refresh(rawRefreshToken: string) {
              if (!rawRefreshToken.startsWith("refresh-")) {
                throw new UnauthorizedException("Refresh token tidak valid");
              }
              const userId = rawRefreshToken.slice("refresh-".length);
              const found = usersStore.find((u) => u.id === userId);
              if (!found) {
                throw new UnauthorizedException("Akun tidak ditemukan");
              }
              const user: UserDto = {
                id: found.id,
                name: found.name,
                email: found.email,
                role: found.role,
              };
              const token = await jwt.signAsync({
                sub: user.id,
                email: user.email,
                role: user.role,
              });
              return { user, token, refreshToken: `refresh-${user.id}` };
            },
            async revokeRefreshToken() {},
            async findUserById(id: string): Promise<UserDto | null> {
              const found = usersStore.find((u) => u.id === id);
              if (!found) return null;
              return {
                id: found.id,
                name: found.name,
                email: found.email,
                role: found.role,
              };
            },
          };
        },
      })
      .overrideProvider(UsersService)
      .useValue({
        async listSales(): Promise<SalesOption[]> {
          return usersStore
            .filter((u) => u.role === "SALES")
            .map(({ id, name, email }) => ({ id, name, email }));
        },
      })
      .overrideProvider(EntitiesService)
      .useValue({
        async list(
          query: ListEntitiesQuery,
          currentUser?: UserDto,
        ): Promise<EntityOption[]> {
          const searchLower = query.search?.trim().toLowerCase();
          const masterMatches = masterEntitiesStore
            .filter((e) => !e.archivedAt)
            .filter((e) => !query.segment || e.segment === query.segment)
            .filter(
              (e) =>
                !searchLower || e.name.toLowerCase().includes(searchLower),
            )
            .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
            .map((e) => ({
              id: e.id,
              name: e.name,
              type: e.type,
              segment: e.segment,
              region: e.region,
              source: "master" as const,
            }));

          const historyMatches: EntityOption[] = masterEntitiesStore
            .filter((e) => Boolean(e.archivedAt))
            .filter((e) => !query.segment || e.segment === query.segment)
            .filter(
              (e) =>
                !searchLower || e.name.toLowerCase().includes(searchLower),
            )
            .filter((e) =>
              activitiesStore.some(
                (a) =>
                  a.entityId === e.id &&
                  (currentUser?.role !== "SALES" ||
                    a.salesId === currentUser.id),
              ),
            )
            .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
            .map((e) => ({
              id: e.id,
              name: e.name,
              type: e.type,
              segment: e.segment,
              region: e.region,
              source: "history" as const,
            }));

          return deduplicateEntities([...masterMatches, ...historyMatches]);
        },
        async create(input: {
          name: string;
          type: string;
          segment: "B2G" | "B2B";
          region: string;
        }) {
          const dup = masterEntitiesStore.find(
            (e) =>
              e.name.trim().toLowerCase() === input.name.trim().toLowerCase() &&
              e.type.trim().toLowerCase() === input.type.trim().toLowerCase(),
          );
          if (dup) {
            throw new ConflictException({
              message: "Entitas dengan nama dan jenis tersebut sudah terdaftar",
            });
          }
          const created = {
            id: `ent-${masterEntitiesStore.length + 1}`,
            ...input,
            archivedAt: null,
          };
          masterEntitiesStore.push(created);
          return { ...created, source: "master" as const };
        },
        async update(id: string) {
          return { id, source: "master" as const };
        },
        async remove(id: string) {
          const target = masterEntitiesStore.find((e) => e.id === id);
          if (!target) throw new NotFoundException("Entitas tidak ditemukan");
          target.archivedAt = new Date();
          return { message: "Entitas berhasil diarsipkan" };
        },
      })
      .overrideProvider(ActivitiesService)
      .useValue({
        async list(
          query: ListActivitiesQuery,
          currentUser: UserDto,
        ): Promise<ListActivitiesResponse> {
          const effectiveSalesId =
            currentUser.role === "ADMIN" ? query.salesId : currentUser.id;
          const searchLower = query.search?.trim().toLowerCase();

          const filtered = activitiesStore.filter((a) => {
            if (effectiveSalesId && a.salesId !== effectiveSalesId) return false;
            if (query.segment && a.segment !== query.segment) return false;
            if (query.status && a.status !== query.status) return false;
            if (query.from && a.visitDate < query.from) return false;
            if (query.to && a.visitDate > query.to) return false;
            if (
              searchLower &&
              !a.entityName.toLowerCase().includes(searchLower)
            ) {
              return false;
            }
            return true;
          });

          const visited = filtered.filter((a) => a.status === "VISITED").length;
          const page = query.page ?? 1;
          const limit = query.limit ?? 10;
          const data = filtered.slice((page - 1) * limit, page * limit);
          return {
            data,
            summary: {
              total: filtered.length,
              visited,
              notVisited: filtered.length - visited,
            },
            pagination: {
              page,
              limit,
              total: filtered.length,
              totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
            },
          };
        },

        async create(
          input: CreateActivityInput,
          currentUser: UserDto,
        ): Promise<ActivityDto> {
          const entity = masterEntitiesStore.find(
            (e) => e.id === input.entityId,
          );
          if (!entity) {
            throw new UnprocessableEntityException({
              message: "Entitas tidak ditemukan",
              errors: [
                { field: "entityId", message: "Entitas tidak ditemukan" },
              ],
            });
          }
          if (input.segment && input.segment !== entity.segment) {
            throw new UnprocessableEntityException({
              message: "Segmen tidak sesuai dengan segmen entitas yang dipilih",
              errors: [
                {
                  field: "segment",
                  message: `Entitas ini terdaftar pada segmen ${entity.segment}`,
                },
              ],
            });
          }
          if (entity.archivedAt && currentUser.role === "SALES") {
            const hasOwnVisit = activitiesStore.some(
              (a) => a.entityId === entity.id && a.salesId === currentUser.id,
            );
            if (!hasOwnVisit) {
              throw new UnprocessableEntityException({
                message: "Entitas ini sudah diarsipkan dan tidak dapat dipilih",
                errors: [
                  {
                    field: "entityId",
                    message:
                      "Entitas ini sudah diarsipkan dan tidak dapat dipilih",
                  },
                ],
              });
            }
          }

          const duplicate = activitiesStore.find(
            (a) =>
              a.salesId === currentUser.id &&
              a.entityName === entity.name &&
              a.entityType === entity.type &&
              a.visitDate === input.visitDate,
          );
          if (duplicate) {
            throw new ConflictException({
              message:
                "Rencana kunjungan untuk entitas dan tanggal tersebut sudah ada",
              errors: [
                {
                  field: "visitDate",
                  message: "Entitas ini sudah dijadwalkan pada tanggal tersebut",
                },
              ],
            });
          }

          seq += 1;
          const created: ActivityDto = {
            id: `11111111-1111-4111-8111-1111111111${seq}`,
            entityId: entity.id,
            entityName: entity.name,
            entityType: entity.type,
            region: entity.region,
            segment: entity.segment,
            visitDate: input.visitDate,
            status: "NOT_VISITED",
            salesId: currentUser.id,
            salesName: currentUser.name,
            visitedAt: null,
          };
          activitiesStore.unshift(created);
          return created;
        },

        async updateStatus(
          id: string,
          input: UpdateActivityInput,
          currentUser: UserDto,
        ): Promise<ActivityDto> {
          const target = activitiesStore.find(
            (a) =>
              a.id === id &&
              (currentUser.role === "ADMIN" || a.salesId === currentUser.id),
          );
          if (!target) {
            throw new NotFoundException("Aktivitas kunjungan tidak ditemukan");
          }
          target.status = input.status;
          target.visitedAt =
            input.status === "VISITED" ? new Date().toISOString() : null;
          return target;
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    expect(jwtService).toBeDefined();
  });

  beforeEach(async () => {
    await resetStore();
  });

  afterAll(async () => {
    await app.close();
  });

  const loginAs = async (email: string) => {
    const agent = request.agent(app.getHttpServer());
    const res = await agent
      .post("/api/auth/login")
      .send({ email, password: "demo1234" })
      .expect(200);
    return { agent, res };
  };

  it("mengizinkan /api/health publik dan menolak endpoint terproteksi tanpa cookie (401)", async () => {
    const healthRes = await request(app.getHttpServer())
      .get("/api/health")
      .expect(200);
    expect(healthRes.body.data).toEqual({ status: "ok" });
    expect(healthRes.body.messageCode).toBe("OK");
    expect(healthRes.body.meta.timestamp).toBeDefined();

    const unauthRes = await request(app.getHttpServer())
      .get("/api/auth/me")
      .expect(401);
    expect(unauthRes.body.error.code).toBe("UNAUTHORIZED");
    expect(unauthRes.body.meta.timestamp).toBeDefined();

    await request(app.getHttpServer()).get("/api/activities").expect(401);
  });

  it("login menyimpan JWT pada cookie httpOnly dan /api/auth/me mengembalikan user", async () => {
    const { agent, res } = await loginAs("sales1@demo.test");
    const cookies = res.headers["set-cookie"] as unknown as string[];
    expect(cookies.some((c) => c.includes("HttpOnly"))).toBe(true);
    expect(res.body.data.user.email).toBe("sales1@demo.test");

    const meRes = await agent.get("/api/auth/me").expect(200);
    expect(meRes.body.data.user.role).toBe("SALES");
  });

  it("filter from=to inklusif pada satu hari dan summary konsisten dengan jumlah data", async () => {
    const { agent } = await loginAs("admin@demo.test");

    const res = await agent
      .get("/api/activities")
      .query({
        segment: "B2G",
        status: "NOT_VISITED",
        from: "2026-12-14",
        to: "2026-12-14",
        search: "Harapan",
      })
      .expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].entityName).toBe("Harapan Jaya");
    expect(res.body.meta.summary).toEqual({
      total: 1,
      visited: 0,
      notVisited: 1,
    });
  });

  it("SALES tidak bisa memanipulasi salesId lewat query atau PATCH activity milik SALES lain (404)", async () => {
    const { agent } = await loginAs("sales1@demo.test");

    // Manipulasi query ?salesId=sales2Id harus tetap hanya mengembalikan milik sales1
    const listRes = await agent
      .get("/api/activities")
      .query({ salesId: sales2Id })
      .expect(200);
    expect(
      listRes.body.data.every((item: ActivityDto) => item.salesId === sales1Id),
    ).toBe(true);

    // Manipulasi URL PATCH /:id milik sales2 harus 404
    await agent
      .patch("/api/activities/11111111-1111-4111-8111-111111111103")
      .send({ status: "VISITED" })
      .expect(404);

    // Endpoint daftar sales khusus ADMIN -> 403 untuk SALES
    await agent.get("/api/users/sales").expect(403);
  });

  it("POST /api/activities mengabaikan salesId di body dan menolak duplikat (409)", async () => {
    const { agent } = await loginAs("sales1@demo.test");

    const created = await agent
      .post("/api/activities")
      .send({
        entityId: "ent-001",
        visitDate: "2026-12-20",
        salesId: sales2Id, // usaha manipulasi
      })
      .expect(201);

    expect(created.body.data.salesId).toBe(sales1Id);

    await agent
      .post("/api/activities")
      .send({
        entityId: "ent-001",
        visitDate: "2026-12-20",
      })
      .expect(409);
  });

  it("GET /api/entities fallback ke riwayat kunjungan tanpa duplikat saat master kosong", async () => {
    const { agent } = await loginAs("admin@demo.test");

    const res = await agent
      .get("/api/entities")
      .query({ search: "Harapan" })
      .expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({
      name: "Harapan Jaya",
      type: "Instansi",
      source: "history",
    });
  });

  it("POST /api/auth/refresh memutar token dan menolak token tidak valid (401)", async () => {
    const { agent } = await loginAs("sales1@demo.test");

    const refreshRes = await agent.post("/api/auth/refresh").expect(200);
    expect(refreshRes.body.data.user.email).toBe("sales1@demo.test");

    await request(app.getHttpServer()).post("/api/auth/refresh").expect(401);
  });

  it("pagination dan sorting pada GET /api/activities menjaga summary tetap konsisten", async () => {
    const { agent } = await loginAs("admin@demo.test");

    const res = await agent
      .get("/api/activities")
      .query({ page: 1, limit: 2, sortBy: "entityName", sortOrder: "asc" })
      .expect(200);

    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 4,
      totalPages: 2,
    });
    expect(res.body.meta.summary.total).toBe(4);
  });

  it("SALES mendapat 403 pada POST/PATCH/DELETE entitas, dan ADMIN mendapat 409 untuk entitas duplikat", async () => {
    const { agent: salesAgent } = await loginAs("sales1@demo.test");
    await salesAgent
      .post("/api/entities")
      .send({ name: "Baru", type: "Instansi", segment: "B2G", region: "Solo" })
      .expect(403);
    await salesAgent
      .patch("/api/entities/ent-001")
      .send({ region: "Solo" })
      .expect(403);
    await salesAgent.delete("/api/entities/ent-001").expect(403);

    const { agent: adminAgent } = await loginAs("admin@demo.test");
    await adminAgent
      .post("/api/entities")
      .send({
        name: "Melati",
        type: "Instansi",
        segment: "B2G",
        region: "Jakarta Pusat",
      })
      .expect(409);
  });

  it("SALES hanya melihat fallback entitas arsip dari kunjungannya sendiri", async () => {
    const { agent: sales1Agent } = await loginAs("sales1@demo.test");
    const res1 = await sales1Agent
      .get("/api/entities")
      .query({ search: "Harapan" })
      .expect(200);
    expect(res1.body.data).toHaveLength(0);

    const { agent: sales2Agent } = await loginAs("sales2@demo.test");
    const res2 = await sales2Agent
      .get("/api/entities")
      .query({ search: "Harapan" })
      .expect(200);
    expect(res2.body.data).toHaveLength(1);
    expect(res2.body.data[0].source).toBe("history");
  });

  it("POST /api/activities menolak entityId tidak ada (422) dan segment tidak cocok (422)", async () => {
    const { agent } = await loginAs("sales1@demo.test");
    await agent
      .post("/api/activities")
      .send({ entityId: "ent-tidak-ada", visitDate: "2026-12-21" })
      .expect(422);

    await agent
      .post("/api/activities")
      .send({
        entityId: "ent-001",
        segment: "B2B",
        visitDate: "2026-12-21",
      })
      .expect(422);

    // SALES 1 belum pernah mengunjungi ent-003 (arsip) -> 422
    await agent
      .post("/api/activities")
      .send({ entityId: "ent-003", visitDate: "2026-12-22" })
      .expect(422);

    // SALES 2 pernah mengunjungi ent-003 (arsip) -> 201
    const { agent: sales2Agent } = await loginAs("sales2@demo.test");
    await sales2Agent
      .post("/api/activities")
      .send({ entityId: "ent-003", visitDate: "2026-12-22" })
      .expect(201);

    // ADMIN boleh memilih entitas arsip -> 201
    const { agent: adminAgent } = await loginAs("admin@demo.test");
    await adminAgent
      .post("/api/activities")
      .send({ entityId: "ent-003", visitDate: "2026-12-23" })
      .expect(201);
  });

  it("GET /api/entities selalu menggabungkan master (lebih dulu) dan riwayat tanpa duplikat", async () => {
    const { agent: adminAgent } = await loginAs("admin@demo.test");
    const res = await adminAgent.get("/api/entities").expect(200);
    const sources = res.body.data.map((e: EntityOption) => e.source);
    expect(sources).toEqual(["master", "master", "history"]);
  });
});
