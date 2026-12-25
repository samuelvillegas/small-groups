# 02 · Product Spec

**Status: REVIEWED, round 1 applied** (15 dic 2026). Source: canvas version `1797270490-723f` + the decisions in doc 01.

### What changed in this version

| Change | Why |
|---|---|
| Several churches, fully isolated. **A staff member belongs to exactly one church** (no switcher). **v1 has one church, created by a seed.** (§0) | Decisions 14–15 dic |
| Only staff log in, with **email + 6-digit code**; staff are **added by email** (§3.0–3.0c) | Decisions 14 dic |
| Participants **never** have an account: the attendance page shows **names only** (§3.11) | Decisions 14 dic |
| The attendance list shows **all names** (filter box), not "after 2 letters" | Decision 14 dic |
| The link stays open for the window chosen when scheduling ("Link abierto") | Prototype, decision 15 dic |
| **New: Programar junta** (weekly with repeat + cancellable dates, or special) (§3.5) | Prototype |
| **New: Mostrar QR** (§3.8) | Prototype |
| **Leader home** redesigned: Junta de hoy (Tomar asistencia + Mostrar QR), Próximas juntas, Cumpleaños de la semana (§3.4) | Prototype |
| **Attendance saves on every tap**; "Guardar asistencia" becomes **Listo** (§3.6) | Prototype |
| **Nueva persona**: phone, **cumpleaños** and **correo** optional; **email is unique** (§3.10) | Prototype, review 15 dic |
| **Permissions**: new "Programar o cancelar juntas" (admin, líder); **asistente can no longer see Te extrañamos**; admin can mark own attendance (§2) | Prototype process board |
| Navigation: **Mi grupo · Juntas · Personas · Seguimiento**, same on mobile and desktop (§3.4) | Prototype, review 15 dic |
| **Review 15 dic:** group photo stored locally on the server; no "Visitas por confirmar"; **desktop and mobile have the same features**; **a leader leads one group only**; editing meetings is required; inferred defaults in Tomar asistencia accepted; no group numbers; leaders are all equal | Review 15 dic |

---

## 0. Churches (multi-tenant) — DECIDED

- The service is built for **many churches**. Each one is an isolated organization: its groups, people, meetings, attendance and stats are only visible inside it.
- **A staff member belongs to exactly one church.** There is **no church switcher** and no "Elige tu iglesia" screen. After login, staff go straight to their church.
- All roles below are within that church.
- **v1: one church, created by a seed script** at first deploy (name, slug, timezone, country code, first admin's name + email). That admin then adds everyone else from the app. There is no platform operator console and no church sign-up in v1.

## 1. Roles

| Role | Account? | Scope | Notes |
|---|---|---|---|
| **Admin** | Yes (staff) | Whole church | Creates groups, assigns leaders, sees all groups and reports. |
| **Líder** | Yes (staff) | **One group** | 1–2 leaders per group (checked by the app), all equal: no "principal" / "colíder" distinction. **A leader leads exactly one group.** Schedules meetings. |
| **Asistente** | Yes (staff) | Own group | A person in the group whom the leader lets help: takes attendance, shows the QR or sends the link, and registers people. **Doesn't see "Te extrañamos"** and can't schedule or cancel meetings. The leader enters their **email** when promoting them; they log in with email + code. |
| **Participante** | **No, never** | Own group, via the attendance link only | Sees the group's **names** and picks their own. No other data. |
| **Visita** | No | — | Someone who came for the first time. Their attendance counts. A leader can later change their role or remove them. |

## 2. Permission matrix [DESIGNED, from "Cómo funciona" (updated)]

| Acción | Admin | Líder | Asistente | Participante |
|---|:-:|:-:|:-:|:-:|
| Crear, editar y archivar grupos | ✅ | — | — | — |
| Ver todos los grupos y reportes | ✅ | — | — | — |
| Asignar o cambiar líderes (1 o 2 por grupo) | ✅ | — | — | — |
| Registrar personas en el grupo | ✅ | ✅ | ✅ | — |
| Dar el rol de Asistente | ✅ | ✅ | — | — |
| **Programar o cancelar juntas** | ✅ | ✅ | — | — |
| Tomar asistencia, **mostrar QR** y enviar el link | ✅ | ✅ | ✅ | — |
| Ver quién no ha venido en un tiempo | ✅ | ✅ | **—** | — |
| Marcar su propia asistencia por link | ✅ | ✅ | ✅ | ✅ |
| Necesita cuenta para entrar | Sí | Sí | Sí | No, solo el link |

> "Líder y Asistente solo ven y editan su propio grupo."

- "Marcar su propia asistencia por link" applies to anyone listed as a person in that group, staff included.
- Enforce this **on the server** in one `can(user, action, groupId)` helper (doc 07 §3). Every form action and API route calls it. Hiding a button in the UI is never the protection.

## 3. Screens

Each screen lists: route · source artboard · content · actions · states.
Mobile = 390 px layout with a bottom tab bar. Desktop = ≥ 1024 px with the sidebar (`aside`). Routes inside a church are under `/c/{church}/` (doc 01 §6). **Every screen exists on both mobile and desktop.**

### 3.0 Apertura (Splash / staff login) [DESIGNED]
`/` · `Splash.dc.html` · Desktop `Desk-Login.dc.html`
- Church name ("[Tu iglesia]"), animated "Estás en **Casa**", tagline "Cada casa, una familia".
- Only **staff** use this screen. Sheet "Entra a tu grupo": field **"Correo"** → **Continuar** → a 6-digit code is emailed → code screen (3.0b).
- Whether or not the email is registered, show the same message, "Te enviamos un código si tu correo está registrado", so the app doesn't reveal who has an account.
- Footnote: "¿Vienes a marcar asistencia? Usa el link que te envió tu líder, no necesitas cuenta."
- The prototype-only "Ver el prototipo como Admin / Líder" switcher is **not** shipped.
- After login, staff go straight to their church. If the account has no active role (e.g. it was removed): "Tu cuenta no tiene acceso. Habla con el administrador de tu iglesia." (`Login-SinAcceso`)
- Home: Admin → `admin/grupos`; Líder/Asistente → `grupo`. Someone who is both admin and leader lands on admin, with "Ver mi grupo" in the profile menu.
- Until a church is known, the splash shows the product name. After that, "[Tu iglesia]" becomes the church's name and logo.

### 3.0b Código de acceso and Perfil [DESIGNED]
`/entrar/codigo` · `Login-Codigo.dc.html`
- 6 inputs (or one numeric field with `autocomplete="one-time-code"`), **Reenviar código** (60 s cooldown), **Cambiar correo**.
- The code expires after 10 minutes, with at most 5 attempts.
- The session lasts **180 days**, renewed with use, so active staff practically never log in again.
- **Perfil y sesiones** (`Perfil`, `Desk-Perfil`, opened from the avatar): account details, the user's devices, "Cerrar sesión en todos los dispositivos", Cerrar sesión.

### 3.0c Agregar staff [DESIGNED in Admin · Líderes, Nuevo grupo, Nueva persona]
- An admin **adds a person's name + email** when making them admin or leader (Nuevo grupo › Líderes, Admin · Líderes). A leader does the same when making someone **Asistente** (Nueva persona or Editar persona).
- This creates the account and the church role right away. No invitation link or email is sent: the admin tells the person "entra con tu correo".
- An email can be staff in **only one church**. Adding an email that is already staff in another church is refused: "Este correo ya pertenece a otra iglesia."
- Within the church, adding an email that already has an account only adds the new role (e.g. a leader who is also made admin).
- Removing someone's last role closes all their sessions.

### 3.1 Admin · Todos los grupos [DESIGNED]
Mobile `Main.dc.html` · Desktop `Desk-Admin.dc.html` · `admin/grupos`
- Header: "Admin · [Tu iglesia]". Desktop adds today's date ("Admin · Domingo 13 dic").
- Stat cards: **Grupos activos**, **Personas**, **Asistencia semana** (%), **Por recuperar · +3 semanas**. Formulas in doc 04 §6.
- Groups list (mobile cards, desktop table): name, day + time, address, leaders ("Marcos y Ana Díaz"), last meeting "9 / 14", status chip **Activo / Baja / Sin líder**. Mobile cards show a bar of last-meeting attendance.
- Sorted by weekday, then time.
- Actions: **Buscar** (group or leader), **Nuevo / Nuevo grupo**, open a group, "+ Asignar líder" on groups without one.
- Nav / sidebar: Grupos · Líderes · Reportes · Ajustes (Reportes is not designed yet).
- Empty state [INFERRED]: "Aún no hay grupos" + "Crear el primer grupo".

### 3.2 Admin · Nuevo grupo / Editar grupo [DESIGNED]
Mobile `Admin-NuevoGrupo.dc.html`, `Admin-EditarGrupo.dc.html` · Desktop `Desk-GrupoForm.dc.html` · `admin/grupos/nuevo`
- **Nombre del grupo** (required), **Día** (Lunes…Domingo), **Hora** (stored 24 h, shown "8:00 PM"), **Dirección**.
- **Líderes · uno o dos**: pick an existing church member, or add a new one by **name + email** (§3.0c). All leaders are equal. "Agregar segundo líder" is hidden once there are 2. Each leader has a remove button (aria "Quitar a …").
- **Crear grupo** → group detail. *(Design change: groups have no number; the canvas's "Grupo 04" labels are dropped.)*
- The group's day, time and address become the defaults for its **weekly meetings** (§3.5).
- The same form, prefilled, serves **Editar grupo** and **Cambiar líderes**, plus **Foto del grupo** (Cambiar / Quitar).
- **Archivar grupo** (in edit): "Ya no aparece en la lista ni crea juntas. Su historial se guarda." The archived state offers **Reactivar**.

### 3.3 Admin · Detalle del grupo [DESIGNED]
Mobile `Admin-Grupo.dc.html` · Desktop `Desk-Grupo.dc.html` · `admin/grupos/[id]`
- **Group photo** (optional, picture slot): uploaded by an admin and **stored on the server's local disk** (a Coolify persistent volume, included in backups; doc 01). Resized on upload, about 1600 px max, WebP. Without a photo, the slot shows the group's initials on a tint.
- "Jueves 8:00 PM", name, address.
- Leaders card "Líderes · 2 de 2" + **Cambiar líderes**.
- Stats: **Asistentes registrados** (14), **Promedio por junta** (10.5), **Última junta** (11 dic · 9 de 14), **Sin venir hace +3 semanas** (3).
- Bar chart **Últimas 8 juntas**, latest bar highlighted, axis from the first date to "11 dic · 9 de 14". The accessible label lists every value.
- **Asistentes** table (Nombre, Rol, Última vez, Últimas 6 juntas dot strip). On mobile this is reached through **Ver asistentes** (Personas).
- Actions: **Editar grupo**, **Ver asistentes**, **Ver como líder** (opens the leader view of this group).

### 3.4 Líder · Mi grupo (home) [DESIGNED, updated]
Mobile `Lider-Inicio.dc.html` · Desktop `Desk-Lider.dc.html` · Asistente `Asistente-Inicio.dc.html`, `Desk-Asistente.dc.html` · `grupo`
- Header: "Líder", group name.
- **On a meeting day:** card **"Junta de hoy · Jueves 11 dic · 8:00 PM"** with **Tomar asistencia** and **Mostrar QR**.
- **On other days:** "Próxima junta: {día} · {hora}" instead.
- Alert card **"3 · Hace tiempo no los vemos · Más de 3 semanas sin asistir"** → Seguimiento. Hidden when 0. **Shown only to admins and leaders**, not asistentes.
- **Próximas juntas** + **Programar**:
  - Rows show the date ("18 Dic"), the name ("Junta semanal" or the special meeting's name, e.g. "Cena navideña"), the time and place ("Jueves 8:00 PM · lugar de siempre", "Sábado 6:00 PM · casa de Ana"), and a tag: **Semanal / Especial / Cancelada** ("No hay junta · Navidad").
  - Tapping a row opens Editar junta. Only admins and leaders can edit or cancel; asistentes see the rows read-only ("Las programa tu líder").
- **Cumpleaños de la semana · ¡a celebrar!**: people in the group whose birthday falls in the current week (Sunday–Saturday), with first name and day ("Lucía · Mié 17 dic"). Hidden when there are none or no birthdays are recorded. **Visible to admins, leaders and asistentes.**
- **Navigation, same on mobile and desktop:** **Mi grupo · Juntas · Personas · Seguimiento** (bottom tab bar on mobile, sidebar on desktop). Seguimiento is hidden for asistentes. Past meetings live under **Juntas** (no separate Historial).
- **Phone is the main use case. Every screen and action exists on both mobile and desktop.** Desktop only lays the same content out differently:
  - **Mi grupo:** one wide dashboard with Junta de hoy, ¿Quién vino hoy?, Próximas juntas, Cumpleaños, Comparte el link and Te extrañamos.
  - **Other screens:** wider layouts, side panels, or dialogs instead of full pages.
- No group switcher: a leader leads one group.

### 3.5 Líder · Programar junta, Juntas, Editar junta [DESIGNED]
Mobile `Lider-Programar.dc.html`, `Lider-Juntas.dc.html`, `Lider-EditarJunta.dc.html`, `Asistente-Juntas.dc.html` · Desktop `Desk-Juntas.dc.html` · `grupo/juntas/…` · Scheduling: admin and líder only
- Title "Programar junta" · "La de cada semana o una especial."
- **Tipo de junta:** toggle **Junta semanal / Junta especial**.
- **Junta especial** adds **Nombre de la junta** (e.g. "Cena navideña"), required.
- **Fecha:** date chips plus "Otro día · calendario".
  - Weekly: the next usual dates ("Jue 18 · día habitual", "Jue 25").
  - Special: the next few days.
- **Hora:** prefilled from the group (weekly) or empty (special).
- **Link abierto:** **Hasta las 11 PM** (default) / **3 horas** / **Todo el día**. This sets when the attendance link closes (doc 04 §4). **Shown for a Junta especial and when editing a single date.** Weekly dates created by "Repetir" always start with **Hasta las 11 PM** ("El link queda abierto hasta las 11 PM; cámbialo en una fecha si hace falta.").
- **Lugar:** weekly defaults to "Calle Los Pinos 214 (de siempre)"; special has its own place (e.g. "Casa de Ana Díaz").
- **Repetir cada {día}** (weekly only, default on): "Se crea sola cada semana. Puedes cancelar una fecha."
- **Programar junta** saves and returns to Mi grupo.
- **Editar junta** (one existing date, required):
  - Change its time, place or link window for that date only.
  - **Cancelar esta junta**, with an optional reason (e.g. "Navidad"). It shows as **Cancelada** and doesn't count as an absence. Other weeks are unaffected. A cancelled date can be reactivated.
  - Changing the repeat rule (day, time, place) updates future weekly dates that haven't happened and weren't edited by hand.
- **Juntas** (nav tab): upcoming dates, with past meetings below. A past meeting opens its attendance to review or correct. Asistentes get a read-only version (no Programar, no Editar).

### 3.6 Líder · Tomar asistencia [DESIGNED, updated]
Mobile `Lider-Asistencia.dc.html` · Desktop section in `Desk-Lider.dc.html` · `grupo/asistencia/[meetingId]`
- "Junta de hoy · Jue 11 dic · Los Pinos" · "¿Quién vino hoy?"
- Counter "**{n}** de {total} presentes" + progress bar + **Marcar todos**.
- "{k} marcaron solos con el link", updated live.
- The [INFERRED] items on this screen are **accepted** as part of the spec (review 15 dic).
- One toggle row per person: avatar, name, subtitle (Líder / Asistente / "Marcó por link · 8:04 PM" / "Vino la junta pasada" / "Visita · primera vez" / "Última vez: 27 nov"). People who marked by link arrive checked.
- **Saves on every tap**: a **"Guardado"** status shows at the top. "Cada toque se guarda solo. Puedes corregirla después."
- Buttons: **Mostrar QR** and **Listo** (back to Mi grupo). There is no "Guardar asistencia".
- Opening this screen **activates the attendance link and QR** for the meeting (doc 04 §4).
- Changes by another leader or asistente, or by the link, appear live.
- Offline: taps are kept on the phone and sent when the connection returns. The status shows **"Sin conexión · se guardará al volver"**.
- Leaders appear in the list and can be marked present.
- It can be reopened later from Juntas to **correct** attendance.
- **Más opciones** menu: **Compartir link**, and **"No hubo junta"**, which marks the meeting cancelled so it doesn't count as an absence. "No hubo junta" is **admins and leaders only** (asistentes don't see it).

### 3.7 Líder · Compartir link [DESIGNED]
Mobile `Lider-Link.dc.html` · Desktop inside `Desk-QR.dc.html` · `grupo/link/[meetingId]`
- "Asistencia por link" · "Comparte **el link** y que cada quien marque".
- Card: "Junta jue 11 dic", the URL, **Copiar**, **WhatsApp** (prefilled message via `https://wa.me/?text=`), **Mostrar QR**. On phones, the system share sheet (`navigator.share`) is offered first.
- Status: **"Abierto hasta las 11:00 PM"** (from the meeting's "Link abierto" option) + **Cerrar link**, which stops every link already shared for this meeting.
- **Ya marcaron · En vivo · {n}**: live list with time, newest first, and a "Dispositivo recordado" sub-label.
- **How to reach it** (accepted 15 dic):
  - **Why:** in the previous prototype the leader home had an **"Enviar link"** button that opened this screen. The updated home shows **Tomar asistencia + Mostrar QR** instead. Leaders still need this screen to share the link with people **who aren't in the room**.
  - **Entry points:** a **"Compartir link"** button on **Mostrar QR**, and the same entry in **Tomar asistencia**'s menu.

### 3.8 Líder · Mostrar QR [DESIGNED]
Mobile `Lider-QR.dc.html` · Desktop `Desk-QR.dc.html` · `grupo/qr/[meetingId]`
- "Junta de hoy · Los Pinos" · **"Escanea y marca"**.
- A large QR of the attendance link, with the short URL under it.
- "Pasa el teléfono o déjalo en la mesa: cada quien escanea y elige su nombre."
- Live status: **"6 de 14 ya marcaron · Se actualiza solo"**.
- **Ver la lista** → Tomar asistencia. **Compartir link** → Compartir link (§3.7). Close (×) → back.
- Keep the screen awake while it is shown (Screen Wake Lock API, where supported).
- If the link closes while it's open, show "Link cerrado" in place of the QR.

### 3.9 Líder · Te extrañamos (Seguimiento) [DESIGNED]
Mobile `Lider-Inactivos.dc.html` · Desktop `Desk-Seguimiento.dc.html` · `grupo/seguimiento` · **Admin and Líder only**
- Filter chips: **+2 semanas · +3 semanas (default) · +1 mes**.
- Rows: avatar, name, "5 semanas · última vez 6 nov", a 6-dot strip of the last 6 meetings (attended or missed, oldest → newest), **Llamar** (`tel:`), **Escribir** (`https://wa.me/<phone>`). Without a phone number, those buttons are hidden.
- Legend: "asistió / faltó · últimas 6 juntas, de la más antigua a la más reciente".
- Only held weekly meetings count; cancelled ones don't (doc 04 §6).
- Empty state [INFERRED]: "Todos han venido últimamente."

### 3.10 Líder · Personas, Nueva / Editar persona [DESIGNED]
Mobile `Lider-Personas.dc.html`, `Lider-Persona.dc.html`, `Lider-PersonaDetalle.dc.html`, `Lider-EditarPersona.dc.html` · Desktop `Desk-Personas.dc.html` · `grupo/personas/…`
- **Personas** (nav tab): the group's list (name, "Vino el 11 dic" / "Última vez: 6 nov", Asistente / Visita tags, 6-meeting dot strip) with a filter and **Agregar**.
- **Nueva persona:**
  - **Nombre completo** (required).
  - **Teléfono · opcional** (WhatsApp; stored E.164 with the church's default country code). Needed for Llamar / Escribir in Te extrañamos.
  - **Cumpleaños · opcional**: **full date** (DD/MM/AAAA, day, month and year). "Cumpleaños de la semana" uses the day and month.
  - **Correo · opcional**. **Required when the role is Asistente**, because it becomes their login ("Será su correo para entrar", §3.0c).
  - **Rol en el grupo**: **Participante** ("Forma parte del grupo y marca su asistencia con el link.") or **Asistente** ("Ayuda al líder: puede tomar asistencia, enviar el link y registrar personas."). Only Admin and Líder see the Asistente option.
  - **Guardar persona**.
- **Email is unique** within the church. A participant's email may later become their login if they are made Asistente, so two people can't share one. Saving an email already used by another person shows "Este correo ya lo usa {nombre}" and is not allowed.
- Phone numbers are **not** unique; families may share one.
- **Detalle de persona:** name, phone (Llamar / Escribir), birthday, email, role, last 6 meetings; **Editar** (prefilled form), **Quitar del grupo**.

### 3.11 Participante · Marcar asistencia [DESIGNED, changed by decision]
Mobile `Part-Marcar.dc.html`, `Part-PrimeraVez.dc.html`, `Part-Estados.dc.html` · Desktop `Desk-Link.dc.html` · `/a/{slug}/{token}` · **no login**
- Header: "Grupo Los Pinos · Jue 11 dic · 8:00 PM" (or the special meeting's name), "¡Qué bueno verte hoy!", place, "Asistencia".
- **¿Quién eres?**: the **full list of the group's participants' names** (alphabetical), with initials avatars and a filter box on top. Tap your name. **Names only**: no phones, roles or history are sent.
- "+ No estoy en la lista, es mi primera vez" → first-time form: **Nombre completo (required)**, **Teléfono · opcional**, plus the same "Recordarme" checkbox. The person is added to the group as **Visita** right away, and their attendance counts. There is no confirmation step. The leader can change their role or remove them from **Personas**.
- **Recordarme en este dispositivo** (default on) · "La próxima vez marcas con un solo toque." A device remembers **one person per group**. Another family member on the same phone uses "¿No eres…? Cambiar persona".
- **Marcar mi asistencia** → success state.
- States:
  - **Link closed or expired:** "Este link ya cerró. Pídele a tu líder el de hoy."
  - **Already marked:** "Ya marcaste hoy a las 8:04 PM."
  - **Meeting cancelled:** "Esta junta se canceló."

### 3.12 Participante · Dispositivo recordado [DESIGNED]
Mobile `Part-Listo.dc.html` · Desktop state of `Desk-Link.dc.html` · same route, when this device is remembered for this group
- "Hola de nuevo, **Sofía**" · "Este dispositivo te recuerda. No necesitas buscar tu nombre: solo toca el botón." · one big **Marcar mi asistencia** button.
- Success: "Listo, Sofía. ¡Ya estás aquí!" "Marcamos tu asistencia a las 8:04 PM. Gracias por venir."
- "¿No eres Sofía? Cambiar persona" forgets this device and shows the list.
- Footer "Te esperamos · {next meeting}" (e.g. "Jue 18 dic · 8:00 PM", or a special meeting's name).

### 3.13 Admin · Líderes and Ajustes [DESIGNED]
Mobile `Admin-Lideres.dc.html`, `Admin-Ajustes.dc.html` · Desktop `Desk-Lideres.dc.html`, `Desk-Ajustes.dc.html`
- **Líderes:** leaders and asistentes with their group; **Agregar líder** (Nombre, Correo, Grupo; "Entrará con su correo, recibirá un código"); remove a role; close a member's sessions.
- **Ajustes:** church name, logo, timezone, country code, "Baja" threshold (default 50 %).

### 3.14 Still not designed
- **Reportes** (admin nav): content not defined yet (doc 06 §4). Hidden in v1 until defined.
- **App:** install-app prompt, 404 / error pages (designed in M5).
- **Seed:** first church + first admin (script, no screen).

## 4. Key flows

0. **First deploy.** The seed creates the church and the first admin (name + email) → the admin logs in with email + code and adds groups and leaders.
1. **Admin creates a group.** Nuevo grupo → add the leader (existing member, or name + email) → admin tells them "entra con tu correo" → leader logs in with email + code → Mi grupo.
2. **Leader schedules meetings.** Programar junta → Junta semanal, "Repetir cada jueves" → the weekly dates appear (link open "Hasta las 11 PM" by default). They can cancel one date (e.g. Navidad) or add a **Junta especial** (e.g. Cena navideña, Sábado 6 PM, casa de Ana).
3. **Meeting day.**
   - Home shows **Junta de hoy** → **Mostrar QR** (phone on the table) and/or share the link on WhatsApp.
   - Participants scan, pick their name and mark. The counter updates live.
   - The leader opens **Tomar asistencia** (link marks already checked) and taps the rest. Each tap saves → **Listo**.
   - The link closes on its own at the chosen time.
4. **First-time visitor.** Opens the link → "es mi primera vez" → name (phone optional) → added as **Visita** and counted present. The leader can later change their role in Personas.
5. **Returning participant.** Opens the link → "Hola de nuevo, Sofía" → one tap.
6. **Follow-up** (admin, leader). "3 · Hace tiempo no los vemos" → Te extrañamos → Escribir (WhatsApp) / Llamar.
7. **Promote to Asistente.** The leader opens a person (or Nueva persona) → Asistente → enters their email → that person logs in with email + code and sees the group's attendance tools. No Te extrañamos, no scheduling, no "Dar el rol de Asistente".
8. **Birthdays.** Staff see "Cumpleaños de la semana" on Mi grupo and can greet them.

## 5. Open product questions

None open. Resolved in review 15 dic: navigation (same four on both), one church per staff (no switcher), one group per leader, no visit confirmation, group photo on local disk, email unique per person, first-time visitor needs only a name, birthday is a full date, "Compartir link" reached from Mostrar QR and Tomar asistencia (§3.7), **asistentes see birthdays**, **one remembered person per device per group** (no families), **no leader reminders** in v1, **"Baja" = under 50 %** of members at the last meeting (default, configurable in Ajustes), **"Recordarme" is a signed cookie** (nothing stored), no group numbers, leaders are all equal.
