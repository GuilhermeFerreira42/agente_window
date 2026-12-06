# U-1 — Configurações unificadas

## Início para a Arena

1. Confira a base em `PLANO_DE_VALIDACAO.json`. O ponto de partida é a branch de trabalho com C-3b homologada e publicada em `24d686a`.
2. Leia `01_SPEC_U_1.md`, `02_MAPA_DE_INTEGRACAO.md`, `03_MATRIZ_DE_ACEITE.md` e `04_VALIDACAO_E_ENTREGA.md`, nessa ordem.
3. Use as fontes históricas em `referencias/` para rastrear as decisões. A SPEC deste pacote consolida a execução e o mapa aponta o código atual.
4. Colete a baseline no Debian e execute a fatia na branch de trabalho. A entrega precisa trazer provas técnicas e roteiro Windows para o proprietário homologar.

O usuário terá uma janela única de Configurações, com Provedores e Personalizações dentro dela. As telas e os dados já existem. O trabalho é integrar a navegação, preservar os rascunhos e manter o funcionamento real de cada tela.

Os scripts incluídos são instrumentos de validação. Eles executam e verificam os testes que a Arena deve implementar. Na base atual, o preflight deve recusar a ausência desses testes.

Mensagem de encaminhamento pronta em `MENSAGEM_PARA_ARENA.md`.
