/**
 * Mots courants par langue, choisis à la main (pas de liste générée) : mots fréquents, sans apostrophe ni trait d'union,
 * avec les accents de la langue. En allemand, les noms gardent leur majuscule.
 */
export const WORD_LANGS = ['en', 'fr', 'de', 'es'] as const;
export type WordLang = (typeof WORD_LANGS)[number];

export function isWordLang(v: unknown): v is WordLang {
  return WORD_LANGS.includes(v as WordLang);
}

/** Mots d'une liste écrite sur plusieurs lignes, sans doublon. */
const list = (s: string) => [...new Set(s.trim().split(/\s+/))];

export const WORDS: Record<WordLang, readonly string[]> = {
  en: list(`
    the be to of and in that have it for not on with he as you do at this but his by from they we say her she or
    an will my one all would there their what so up out if about who get which go me when make can like time no just
    him know take people into year your good some could them see other than then now look only come its over think also
    back after use two how our work first well way even new want because any these give day most us great small large
    place world house water light night room hand head home school story point mother father friend family name life
    word number part side city country child money music book paper letter table window door street river garden
    tree flower animal bird horse morning evening summer winter answer question problem idea reason moment minute
    second hour week month began learn write read speak listen talk walk run sleep drive build open close start stop
    follow change move live help show play turn hold bring keep leave feel seem find tell ask call try need mean
    happy early late quick slow young old long short high low near far easy hard warm cold clear simple strong
    every never always often again together around between under above below before during without against along
`),
  fr: list(`
    le la les un une des et en à au du de pour dans sur avec sans sous chez par mais ou donc car ni que qui quoi
    il elle on nous vous ils elles je tu moi toi lui leur notre votre mon ton son ce cet cette ces tout tous toute
    être avoir faire dire aller voir savoir pouvoir vouloir venir devoir prendre trouver donner parler aimer passer
    mettre croire porter penser rester partir suivre vivre comprendre attendre sortir entrer jouer lire écrire
    ouvrir fermer finir choisir apprendre répondre marcher courir chanter manger boire dormir travailler
    temps année jour nuit matin soir heure semaine mois vie monde pays ville maison école rue chemin porte fenêtre
    table chaise livre lettre papier mot nom main tête yeux corps enfant père mère frère ami famille
    homme femme gens histoire question réponse idée raison problème moment travail argent musique jardin arbre
    fleur oiseau cheval chien chat eau feu terre ciel mer soleil lune étoile pluie neige vent été hiver printemps
    automne grand petit bon mauvais beau jeune vieux nouveau premier dernier long court haut bas facile difficile
    rapide lent chaud froid clair simple fort doux heureux content déjà encore toujours jamais souvent ensemble
    très trop peu beaucoup aussi bien mieux ici là après avant pendant depuis vers entre contre près loin
    déjeuner café gâteau fête élève être même où âge château forêt île hôpital théâtre façon garçon reçu
`),
  de: list(`
    der die das und ist nicht ein eine zu den von mit sich des auf für im dem es an auch als wie aus bei nach
    um noch nur oder aber wenn so wir ihr sie er ich du man kann wird war hat sind sein haben werden können
    müssen sollen wollen dürfen gehen kommen sehen machen sagen geben finden bleiben stehen liegen lassen
    heißen denken wissen nehmen bringen leben spielen arbeiten lernen lesen schreiben sprechen hören fahren
    laufen schlafen essen trinken öffnen schließen beginnen fragen antworten zeigen kaufen suchen helfen
    Zeit Jahr Tag Nacht Morgen Abend Stunde Woche Monat Leben Welt Land Stadt Haus Schule Straße Weg Tür Fenster
    Tisch Stuhl Buch Brief Papier Wort Name Hand Kopf Auge Herz Kind Vater Mutter Bruder Schwester Freund Familie
    Mann Frau Leute Geschichte Frage Antwort Idee Grund Problem Moment Arbeit Geld Musik Garten Baum Blume Vogel
    Pferd Hund Katze Wasser Feuer Erde Himmel Meer Sonne Mond Stern Regen Schnee Wind Sommer Winter Frühling
    groß klein gut schlecht schön jung alt neu erste letzte lang kurz hoch tief leicht schwer schnell langsam
    warm kalt klar einfach stark glücklich schon immer nie oft zusammen sehr viel wenig hier dort heute morgen
    früh spät über unter vor hinter zwischen gegen ohne durch während schön Mädchen Größe Bäckerei Brücke
`),
  es: list(`
    el la los las un una unos y en de del a al por para con sin sobre entre hasta desde pero o ni que quien
    yo tú él ella nosotros ellos usted mi tu su nuestro este esta estos ese esa todo toda todos mucho poco
    ser estar haber tener hacer decir ir ver dar saber querer poder venir llegar pasar deber poner parecer
    quedar creer hablar llevar dejar seguir encontrar llamar pensar salir volver tomar conocer vivir sentir
    escribir leer abrir cerrar empezar terminar jugar trabajar aprender comer beber dormir correr cantar
    tiempo año día noche mañana tarde hora semana mes vida mundo país ciudad casa escuela calle camino puerta
    ventana mesa silla libro carta papel palabra nombre mano cabeza ojo corazón cuerpo niño padre madre hermano
    hermana amigo familia hombre mujer gente historia pregunta respuesta idea razón problema momento trabajo
    dinero música jardín árbol flor pájaro caballo perro gato agua fuego tierra cielo mar sol luna estrella
    lluvia nieve viento verano invierno primavera otoño grande pequeño bueno malo bonito joven viejo nuevo
    primero último largo corto alto bajo fácil difícil rápido lento caliente frío claro simple fuerte feliz
    ya siempre nunca también muy bien mal aquí allí después antes durante cerca lejos mañana además así
    español año niña montaña canción corazón lápiz árbol café música jamás según también rincón
`),
};
