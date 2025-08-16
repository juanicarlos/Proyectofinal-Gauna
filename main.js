// --- Utils ---
const formatCurrency = (num) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(num);

// --- Storage wrapper ---
const storage = {
  set: (key, val) => localStorage.setItem(key, JSON.stringify(val)),
  get: (key) => JSON.parse(localStorage.getItem(key)),
  clear: () => localStorage.clear()
};

// --- Auth ---
// --- Auth ---
function initLogin() {
  const form = document.getElementById("loginForm");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const usuario = document.getElementById("usuario").value;
    const contraseña = document.getElementById("contraseña").value;

    if (usuario === "Juangauna" && contraseña === "1234") {
      // Mantener saldo y USD si ya existen
      if (storage.get("saldo") === null) storage.set("saldo", 100000);
      if (storage.get("usd") === null) storage.set("usd", 0);

      // Guardar usuario y tarjetas
      storage.set("usuario", usuario);
      if (!storage.get("tarjetaDebito")) {
        storage.set("tarjetaDebito", {
          numero: "4567 8901 2345 6789",
          vencimiento: "08/29",
          titular: "Juan Gauna"
        });
      }
      if (!storage.get("tarjetaCredito")) {
        storage.set("tarjetaCredito", {
          numero: "1234 5678 9012 3456",
          vencimiento: "04/29",
          titular: "Juan Gauna",
          limite: 300000,
          disponible: 180000
        });
      }

      Swal.fire({
        icon: "success",
        title: "Ingreso exitoso",
        text: "Bienvenido a su cuenta"
      }).then(() => {
        window.location.href = "inicio.html";
      });
    } else {
      Swal.fire({
        icon: "error",
        title: "Acceso denegado",
        text: "Usuario o contraseña incorrecta"
      });
    }
  });
}

// --- Dashboard ---
function initDashboard() {
  const user = storage.get("usuario");
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  const saldoEl = document.getElementById("saldo");
  const usuarioNombre = document.getElementById("usuarioNombre");
  const logoutBtn = document.getElementById("logoutBtn");

  const botones = {
    verSaldo: document.getElementById("btn-ver-saldo"),
    transferir: document.getElementById("btn-transferir"),
    extraer: document.getElementById("btn-extraer"),
    verTarjetas: document.getElementById("btn-ver-tarjetas"),
    abrirUSD: document.getElementById("btn-abrir-usd"),
    comprarUSD: document.getElementById("btn-comprar-usd"),
    verUSD: document.getElementById("btn-ver-usd"),
    ingresarDinero: document.getElementById("btn-ingresar-dinero")
  };

  const renderSaldo = () => {
    saldoEl.textContent = formatCurrency(storage.get("saldo"));
  };

  usuarioNombre.textContent = user;
  renderSaldo();

  logoutBtn.addEventListener("click", () => {
    storage.clear();
    window.location.href = "index.html";
  });

  // --- Operaciones ---
  botones.verSaldo.addEventListener("click", () => {
    Swal.fire({
      icon: "info",
      title: "Saldo disponible",
      text: `Tu saldo es ${formatCurrency(storage.get("saldo"))}`
    });
  });

  botones.transferir.addEventListener("click", () => {
    Swal.fire({
      title: "Transferir dinero",
      html: `
        <input type="text" id="destinatario" class="swal2-input" placeholder="Destinatario">
        <input type="number" id="monto" class="swal2-input" placeholder="Monto a transferir">
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Transferir",
      preConfirm: () => {
        const destinatario = document.getElementById("destinatario").value.trim();
        const monto = parseFloat(document.getElementById("monto").value);
        if (!destinatario) return "Debe ingresar un destinatario";
        if (isNaN(monto) || monto <= 0) return "Ingrese un monto válido";
        if (monto > storage.get("saldo")) return "Fondos insuficientes";

        storage.set("saldo", storage.get("saldo") - monto);
      }
    }).then((res) => {
      if (res.isConfirmed) {
        renderSaldo();
        Swal.fire({
          icon: "success",
          title: "Transferencia realizada",
          text: `Se transfirieron ${formatCurrency(parseFloat(document.getElementById("monto").value))} a ${document.getElementById("destinatario").value}`
        });
      }
    });
  });

  botones.extraer.addEventListener("click", () => {
    Swal.fire({
      title: "Extraer dinero",
      input: "number",
      inputLabel: "Monto a extraer",
      showCancelButton: true,
      confirmButtonText: "Extraer",
      preConfirm: (value) => {
        const monto = parseFloat(value);
        if (isNaN(monto) || monto <= 0) return "Ingrese un monto válido";
        if (monto > storage.get("saldo")) return "Fondos insuficientes";
        storage.set("saldo", storage.get("saldo") - monto);
        renderSaldo();
      }
    });
  });

  botones.ingresarDinero.addEventListener("click", () => {
    Swal.fire({
      title: "Ingresar dinero",
      input: "number",
      inputAttributes: { min: 1 },
      inputLabel: "Monto a ingresar",
      showCancelButton: true,
      confirmButtonText: "Depositar",
      preConfirm: (monto) => {
        monto = parseFloat(monto);
        if (isNaN(monto) || monto <= 0) return "Ingrese un monto válido";
        storage.set("saldo", storage.get("saldo") + monto);
        renderSaldo();
      }
    }).then((res) => {
      if (res.isConfirmed) {
        Swal.fire({
          icon: "success",
          title: "Depósito exitoso",
          text: `Se ingresaron $${parseFloat(res.value).toFixed(2)} a tu cuenta`
        });
      }
    });
  });

  botones.abrirUSD.addEventListener("click", () => {
    if (storage.get("usd") !== null) {
      Swal.fire("Cuenta USD existente", "Ya tenés una cuenta en dólares.", "info");
      return;
    }
    storage.set("usd", 0);
    Swal.fire("Cuenta USD abierta", "Tu cuenta en dólares fue creada.", "success");
  });

  botones.comprarUSD.addEventListener("click", () => {
    Swal.fire({
      title: "Comprar dólares",
      input: "number",
      inputLabel: "Monto en USD (cotización $1000)",
      showCancelButton: true,
      confirmButtonText: "Comprar",
      preConfirm: (value) => {
        const montoUSD = parseFloat(value);
        const costo = montoUSD * 1000;
        if (isNaN(montoUSD) || montoUSD <= 0) return "Ingrese un monto válido";
        if (costo > storage.get("saldo")) return "Fondos insuficientes";
        storage.set("saldo", storage.get("saldo") - costo);
        storage.set("usd", storage.get("usd") + montoUSD);
        renderSaldo();
      }
    });
  });

  botones.verUSD.addEventListener("click", () => {
    Swal.fire({
      icon: "info",
      title: "Cuenta en USD",
      text: `Saldo disponible: USD ${storage.get("usd")}`
    });
  });

  botones.verTarjetas.addEventListener("click", () => {
    const debito = storage.get("tarjetaDebito");
    const credito = storage.get("tarjetaCredito");
    Swal.fire({
      title: "Tus Tarjetas",
      html: `
        <h4>💳 Débito</h4>
        <p><b>Número:</b> ${debito.numero}</p>
        <p><b>Vencimiento:</b> ${debito.vencimiento}</p>
        <p><b>Titular:</b> ${debito.titular}</p>
        <hr>
        <h4>💳 Crédito</h4>
        <p><b>Número:</b> ${credito.numero}</p>
        <p><b>Vencimiento:</b> ${credito.vencimiento}</p>
        <p><b>Titular:</b> ${credito.titular}</p>
        <p><b>Límite:</b> ${formatCurrency(credito.limite)}</p>
        <p><b>Disponible:</b> ${formatCurrency(credito.disponible)}</p>
      `
    });
  });
}

// --- Init ---
document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("loginForm")) initLogin();
  if (document.querySelector(".inicio")) initDashboard();
});
