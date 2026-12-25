# Le relais du mode à deux

Il relie deux navigateurs : un salon par partie, deux places, et le dernier état de la partie pour celui qui revient. Il ne connaît aucune énigme et ne voit jamais les clés d'IA.

- `room.js` : les règles d'un salon, sans rien de propre à un hébergeur.
- `cloudflare.js` et `wrangler.jsonc` : la version en ligne, `wss://salon.mornati.net`, avec un Durable Object par salon.
- `node.js` : la même chose pour Node. `npm start` et les tests s'en servent.

## Déploiement

Cloudflare suit la branche `main` et redéploie quand `server/` ou `engine/net/codes.js` change. Réglages du projet `hermetic-relay` : dossier racine `server`, commande `npx wrangler deploy`. Aucun jeton n'est gardé dans ce dépôt.

Pour héberger le relais ailleurs, appelle `relay(serveurHttp, { origins: ['https://hermetic.mornati.net'] })` et change `RELAY` dans `engine/net/room.js`, ainsi que l'adresse dans la politique de sécurité de chaque `duo.html`.

## Limites

Un message fait 8 Ko au plus, avec 20 messages par seconde en moyenne. Un salon est effacé après 2 heures sans message. Le relais refuse les autres sites, ce qui n'arrête pas un programme écrit exprès : les limites et le quota gratuit s'en chargent.
