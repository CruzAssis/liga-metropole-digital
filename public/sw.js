// O app antigo instalava um service worker que guardava páginas e imagens no aparelho. O app novo não usa nenhum.
// Este arquivo entra no lugar do antigo em quem ainda o tem: apaga o que ficou guardado e se remove.
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) =>
        Promise.all(nomes.filter((nome) => nome.startsWith("liga-metropole")).map((nome) => caches.delete(nome))),
      ),
  );
  // Fora do waitUntil de propósito: esperar o próprio desligamento aqui travaria a próxima página aberta.
  self.registration.unregister();
});
