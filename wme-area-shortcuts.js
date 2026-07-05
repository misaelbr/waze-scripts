// ==UserScript==
// @name         WME Atalhos de Área (Lago, Rio, Posto)
// @namespace    https://greasyfork.org/users/seu_usuario
// @version      4.0
// @description  Cria rapidamente Áreas de Mar/Lago, Rio/Córrego e Postos de Combustível usando o WME SDK.
// @author       Você
// @match        https://www.waze.com/*/editor*
// @match        https://www.waze.com/editor*
// @match        https://beta.waze.com/*/editor*
// @match        https://beta.waze.com/editor*
// @exclude      https://www.waze.com/user/editor*
// @grant        none
// ==/UserScript==

(() => {
  let sdk;

  const bootstrap = () => {
    if (window.SDK_INITIALIZED) {
      window.SDK_INITIALIZED.then(initSDK).catch((e) =>
        console.error("WME Atalhos: Erro na promessa do SDK", e),
      );
    } else {
      console.error(
        "WME Atalhos: WME SDK não encontrado nesta versão do Waze.",
      );
    }
  };

  function initSDK() {
    if (!window.getWmeSdk) return;

    // Registra o script no Waze
    sdk = window.getWmeSdk({
      scriptId: "wme-area-shortcuts",
      scriptName: "Atalhos de Área",
    });

    // 1. Atalho: Mar/Lago/Lagoa (Alt+W)
    sdk.Shortcuts.createShortcut({
      shortcutId: "wme-draw-water",
      description: "Desenhar Mar/Lago/Lagoa",
      shortcutKeys: "A+w",
      callback: () => startDrawingFeature("SEA_LAKE_POOL", "Mar/Lago/Lagoa"),
    });

    // 2. Atalho: Rio/Córrego (Alt+R)
    sdk.Shortcuts.createShortcut({
      shortcutId: "wme-draw-river",
      description: "Desenhar Rio/Córrego",
      shortcutKeys: "A+r",
      callback: () => startDrawingFeature("RIVER_STREAM", "Rio/Córrego"),
    });

    // 3. Atalho: Posto de Combustível (Alt+G)
    sdk.Shortcuts.createShortcut({
      shortcutId: "wme-draw-gas",
      description: "Desenhar Posto de Combustível",
      shortcutKeys: "A+g",
      callback: () =>
        startDrawingFeature("GAS_STATION", "Posto de Combustível"),
    });

    console.log(
      "WME Atalhos: Inicializado com sucesso (v4.0)! Pressione Alt+W, Alt+R ou Alt+G.",
    );
  }

  // Função Genérica Mestra para qualquer Área
  function startDrawingFeature(category, label) {
    console.log(`WME Atalhos: Iniciando desenho para ${label}...`);

    // Chama a API do SDK para desenhar o polígono
    sdk.Map.drawPolygon()
      .then((geometry) => {
        console.log(
          `WME Atalhos: Polígono desenhado! Salvando como ${label}...`,
        );

        // Localiza o método de injeção na API do SDK
        const addMethod =
          sdk.DataModel.Venues.addFeature ||
          sdk.DataModel.Venues.addVenue ||
          sdk.DataModel.Venues.add;

        if (typeof addMethod === "function") {
          // Injeta o local com a categoria passada por parâmetro
          const newVenue = addMethod.call(sdk.DataModel.Venues, {
            category: category,
            categories: [category],
            geometry: geometry,
          });

          const venueId =
            typeof newVenue.getId === "function"
              ? newVenue.getId()
              : newVenue.id;

          // Seleciona o novo local
          sdk.Editing.setSelection({
            selection: {
              ids: [venueId],
              objectType: "venue",
            },
          });

          console.log(`WME Atalhos: ${label} criado e selecionado!`);
        } else {
          // FALLBACK ROBUSTO
          console.warn(
            "WME Atalhos: SDK falhou. Usando a injeção clássica (ActionManager)...",
          );
          const AddFeatureAction = require("Waze/Action/AddFeature");
          const Venue = require("Waze/Feature/Vector/Venue");

          const venueObj = new Venue({
            geometry: geometry,
            categories: [category],
          });

          W.model.actionManager.add(new AddFeatureAction(venueObj));
          W.selectionManager.setSelectedModels([venueObj]);
        }
      })
      .catch((err) => {
        console.warn(
          `WME Atalhos: Desenho de ${label} abortado pelo usuário.`,
          err,
        );
      });
  }

  bootstrap();
})();
