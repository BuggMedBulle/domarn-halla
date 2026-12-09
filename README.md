# Domarn, hallå? 👋

Minimalistisk tjänst för AI-förklaringar av ishockeyregler och domslut. Stöd för textfrågor och upp till fem bilder via drag-and-drop, filväljare eller inklistring.

## Driftsätt på Vercel

1. Importera `BuggMedBulle/domarn-halla` på https://vercel.com/new (framework: Other).
2. Ange `OPENAI_API_KEY` under Project Settings → Environment Variables. Spara aldrig nyckeln i GitHub.
3. Deploy. Vercel skapar `/api/analyze` automatiskt.
4. Testa en textfråga och en fråga med bild.

## Officiella regler

Tjänsten kan söka på webben efter regler, men har **inte** en verifierad, indexerad regelbok som standard. För bättre regelhänvisningar: skapa en OpenAI vector store, ladda upp Spelregler, Justeringar och Situationshandbok för aktuell säsong, och sätt `OPENAI_VECTOR_STORE_ID` i Vercel. Kontrollera återanvändningsvillkoren för dokumenten. https://swehockey.se/domare/information/ladda-ned-regelboken/

## Säkerhet och begränsningar

API-nyckeln används bara på servern. Webbplatsen är en oberoende tjänst och inte ett officiellt domslut. En bild kan sällan ensam avgöra händelseförloppet. För offentlig lansering bör du lägga till rate limiting/bot-skydd och sätta API-budgetgränser. OpenAI API kostar pengar.
