(() => {
  const ESTADOS = ['Pendiente', 'En revisión', 'Aprobado', 'Rechazado'];

  const template = document.createElement('template');
  template.innerHTML = `
    <style>
      :host{display:block;font-family:Roboto,Arial;padding:12px;font-size:14px}
      h3{margin:0 0 8px}
      input,select,button,textarea{width:100%;margin:4px 0;padding:6px}
      button{background:#0078d4;color:#fff;border:0;border-radius:2px;cursor:pointer}
      button.exportar{background:#107c10}
      .lista{max-height:40vh;overflow:auto}
      .item{border:1px solid #e0e0e0;margin:4px 0;padding:6px;border-radius:3px;cursor:pointer}
      .responsable,.fecha,.estado{font-size:12px;color:#444}
      textarea{resize:vertical;height:50px}
      #dlgCambio{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:#fff;border:1px solid #999;padding:20px;z-index:1000;width:90%;max-width:400px}
      #overlay{position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,.4);z-index:999}
    </style>
    <h3>Flujo-Sedemi</h3>
    <input id="buscar" placeholder="Buscar documento...">
    <select id="selEstado"><option value="">Todos los estados</option></select>
    <button class="exportar" id="btnExport">Exportar CSV</button>
    <div id="lista" class="lista"></div>

    <div id="overlay" hidden></div>
    <div id="dlgCambio" hidden>
      <h4>Cambiar estado</h4>
      <p>Documento: <b id="docName"></b></p>
      <label>Estado nuevo:
        <select id="nuevoEstado"></select>
      </label>
      <label>Responsable:
        <select id="responsable"></select>
      </label>
      <label>Fecha límite:
        <input type="date" id="fechaLim">
      </label>
      <label>Comentario:
        <textarea id="comentario" placeholder="Motivo del cambio..."></textarea>
      </label>
      <button id="btnGuardar">Guardar cambio</button>
      <button id="btnCancelar">Cancelar</button>
    </div>
  `;

  class FlujoSedemiPanel extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({mode:'open'}).appendChild(template.content.cloneNode(true));
      this.docs = []; this.users = []; this.docActual = null;
      this.shadowRoot.getElementById('btnExport').onclick = () => this.exportarCSV();
      this.shadowRoot.getElementById('buscar').oninput = () => this.render();
      this.shadowRoot.getElementById('selEstado').onchange = () => this.render();
      this.shadowRoot.getElementById('btnGuardar').onclick = () => this.guardarCambio();
      this.shadowRoot.getElementById('btnCancelar').onclick = () => this.cerrarDlg();
    }

    async connectedCallback() {
      await this.cargarUsuarios();
      await this.cargarDocs();
      this.llenarSelectores();
      this.render();
      this.agregarBotonAyuda();
    }

    async cargarUsuarios() { this.users = await trimbleConnect.users.getAll(); }
    async cargarDocs() {
      this.docs = await trimbleConnect.documents.getAll();
      for (const d of this.docs) {
        if (!d.attributes) d.attributes = {};
        if (!d.attributes.estado) d.attributes.estado = 'Pendiente';
        if (!d.attributes.responsable) d.attributes.responsable = '';
        if (!d.attributes.fechaLimite) d.attributes.fechaLimite = '';
      }
    }

    llenarSelectores() {
      const selEst = this.shadowRoot.getElementById('selEstado');
      ESTADOS.forEach(e => { selEst.innerHTML += `<option value="${e}">${e}</option>`; });
    }

    render() {
      const txt = this.shadowRoot.getElementById('buscar').value.toLowerCase();
      const est = this.shadowRoot.getElementById('selEstado').value;
      const lista = this.shadowRoot.getElementById('lista');
      lista.innerHTML = '';
      this.docs
        .filter(d => !txt || d.name.toLowerCase().includes(txt))
        .filter(d => !est || d.attributes.estado === est)
        .forEach(doc => {
          const div = document.createElement('div');
          div.className = 'item';
          div.innerHTML = `
            <div><b>${doc.name}</b></div>
            <div class="estado">Estado: ${doc.attributes.estado}</div>
            <div class="responsable">Responsable: ${doc.attributes.responsable || '-'}</div>
            <div class="fecha">Fecha límite: ${doc.attributes.fechaLimite || '-'}</div>
          `;
          div.onclick = () => this.abrirDlg(doc);
          lista.appendChild(div);
        });
    }

    abrirDlg(doc) {
      this.docActual = doc;
      const dlg = this.shadowRoot.getElementById('dlgCambio');
      this.shadowRoot.getElementById('docName').textContent = doc.name;
      const selNE = this.shadowRoot.getElementById('nuevoEstado');
      selNE.innerHTML = '';
      const trans = { 'Pendiente': ['En revisión'], 'En revisión': ['Aprobado', 'Rechazado'], 'Aprobado': [], 'Rechazado': ['Pendiente'] }[doc.attributes.estado] || [];
      trans.forEach(e => selNE.innerHTML += `<option value="${e}">${e}</option>`);
      if (!trans.length) selNE.innerHTML = '<option value="">No disponible</option>';
      const selRes = this.shadowRoot.getElementById('responsable');
      selRes.innerHTML = '<option value="">- Sin asignar -</option>';
      this.users.forEach(u => selRes.innerHTML += `<option value="${u.name}">${u.name}</option>`);
      this.shadowRoot.getElementById('fechaLim').value = doc.attributes.fechaLimite;
      this.shadowRoot.getElementById('comentario').value = '';
      this.mostrarOverlay(true);
      dlg.hidden = false;
    }

    cerrarDlg() { this.mostrarOverlay(false); this.shadowRoot.getElementById('dlgCambio').hidden = true; }

    mostrarOverlay(on) { this.shadowRoot.getElementById('overlay').hidden = !on; }

    async guardarCambio() {
      const nuevo = this.shadowRoot.getElementById('nuevoEstado').value;
      if (!nuevo) return alert('Selecciona un estado válido');
      const resp = this.shadowRoot.getElementById('responsable').value;
      const fecha = this.shadowRoot.getElementById('fechaLim').value;
      const coment = this.shadowRoot.getElementById('comentario').value.trim();
      this.docActual.attributes.estado = nuevo;
      this.docActual.attributes.responsable = resp;
      this.docActual.attributes.fechaLimite = fecha;
      await trimbleConnect.documents.update(this.docActual.id, { attributes: this.docActual.attributes });
      this.cerrarDlg();
      await this.cargarDocs();
      this.render();
      trimbleConnect.notification.show('Estado actualizado', `"${this.docActual.name}" ahora está ${nuevo}`);
    }

    exportarCSV() {
      let csv = 'Nombre;Estado;Responsable;Fecha limite\n';
      this.docs.forEach(d => {
        csv += `${d.name};${d.attributes.estado};${d.attributes.responsable};${d.attributes.fechaLimite}\n`;
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'flujo-sedemi.csv';
      link.click();
    }

    agregarBotonAyuda() {
      const btn = document.createElement('button');
      btn.textContent = '❓ Ayuda';
      btn.style.cssText = 'position:fixed; bottom:20px; right:20px; z-index:9999; padding:8px 14px; border-radius:50px; border:0; background:#0078d4; color:#fff; cursor:pointer;';
      btn.onclick = () => window.open('https://sedemi.github.io/flujo-sedemi/Manual-Flujo-Sedemi.pdf', '_blank');
      document.body.appendChild(btn);
    }
  }

  customElements.define('flujo-sedemi-panel', FlujoSedemiPanel);
  trimbleConnect.panels.register('flujo-sedemi', FlujoSedemiPanel');
})();