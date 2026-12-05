"""The series: 10 episodes, one city each, in French and English. The fox of Petits Savants needs ten letters,
hidden in ten cities, to open a secret message for every child; in each city a kid traces one letter on the phone
slate. Episode 10 (Kinshasa) reveals the word: SUPERSTARS.

python3 story/cities.py <id>  prints the voice script of one episode (id: e.g. 01-paris-fr)."""

WORD = "SUPERSTARS"
# number, city id, French name, English name, kid, girl?, landmark line (fr, en), fox's greeting twist (fr, en),
# where he goes next (fr, en), voices (fr, en)
EPISODES = [
    (1, "paris", "Paris", "Paris", "Léa", True,
     ("Même la tour Eiffel l'a vu !", "Even the Eiffel Tower saw it!"), None, ("Bruxelles", "Brussels"),
     ("KmqhNPEmmOndTBOPk4mJ", "CqSwFbfWKBt9DQkSW9UV")),
    (2, "bruxelles", "Bruxelles", "Brussels", "Noah", False,
     ("Même l'Atomium l'a vu !", "Even the Atomium saw it!"),
     ("Ça sent la gaufre, ici !", "It smells like waffles in here!"),
     ("mais il s'est trompé de chaîne… direction Londres", "but he picked the wrong channel… next stop, London"),
     ("qbcUCuBjo1M1zPB7flaB", "ujcXHLWtGPYXnqBoMBgg")),
    (3, "london", "Londres", "London", "Amelia", True,
     ("Même Big Ben l'a vu !", "Even Big Ben saw it!"),
     ("Il pleut même dans la télé !", "It's even raining inside the TV!"),
     ("direction New York, de l'autre côté de l'océan", "next stop, New York, across the ocean"),
     ("ZYOBieLaunTiQrTrvNQq", "h5EerLZbdVHFXe9rEGjM")),
    (4, "newyork", "New York", "New York", "Jayden", False,
     ("Même la statue de la Liberté l'a vu !", "Even the Statue of Liberty saw it!"),
     ("Ici, même les télés ne dorment jamais !", "Here, even the TVs never sleep!"),
     ("direction Montréal… où il fait très, très froid", "next stop, Montreal… where it's very, very cold"),
     ("papd083UqIoSWdSkh3fG", "loY1uopAz31XyhAEhNSa")),
    (5, "montreal", "Montréal", "Montreal", "Rosalie", True,
     ("Tout Montréal l'a vu, même sous la neige !", "The whole of Montreal saw it, even in the snow!"),
     ("Brrr… j'ai les moustaches gelées !", "Brrr… my whiskers are frozen!"),
     ("direction Tokyo ! Mais le message secret a commencé à briller", "next stop, Tokyo! But the secret message started to glow"),
     ("Yx2a8qp2EqI9c5i8MzBo", "dmWfLQZJq7wNPv9WmtiM")),
    (6, "tokyo", "Tokyo", "Tokyo", "Yuki", True,
     ("Tout Tokyo l'a vu !", "The whole of Tokyo saw it!"),
     ("Le message brille de plus en plus !", "The message is glowing brighter and brighter!"),
     ("direction Sydney, à l'autre bout du monde", "next stop, Sydney, on the other side of the world"),
     ("LhrEZOOs3bTtc3hRH1f7", "XvLoeRMiL61xTijlXYxl")),
    (7, "sydney", "Sydney", "Sydney", "Jack", False,
     ("Même l'Opéra l'a vu !", "Even the Opera House saw it!"),
     ("Ici, on est déjà demain !", "Here, it's already tomorrow!"),
     ("direction Dubaï", "next stop, Dubai"),
     ("YyBPg232AeT4Ja06zxV6", "dSX8MUEljgxrFygPwhF5")),
    (8, "dubai", "Dubaï", "Dubai", "Omar", False,
     ("Même la plus haute tour du monde l'a vu !", "Even the tallest tower in the world saw it!"),
     ("Il fait chaud dans la télé !", "It's hot inside the TV!"),
     ("direction Dakar, en Afrique", "next stop, Dakar, in Africa"),
     ("3Tp5mYhT9wrfnry9pzvV", "DGqQmo441r9TwJq0migX")),
    (9, "dakar", "Dakar", "Dakar", "Moussa", False,
     ("Tout Dakar l'a vu, jusqu'à la mer !", "The whole of Dakar saw it, all the way to the sea!"),
     ("Plus que deux lettres avant le grand secret !", "Only two letters before the big secret!"),
     ("direction Kinshasa, pour la toute dernière lettre", "next stop, Kinshasa, for the very last letter"),
     ("qGwq3bbZd3aOEpsBcuc6", "1De8nfuNBQ9LExG6IfSh")),
    (10, "kinshasa", "Kinshasa", "Kinshasa", "Grâce", True,
     ("Tout Kinshasa l'a vu, jusqu'au fleuve Congo !", "The whole of Kinshasa saw it, all the way to the Congo River!"),
     None, None,
     ("2mKBTbY0l488i1XZBHuM", "sBOOpM6ICWiYIpG41Nur")),
]
HINT = {  # a word for each letter, so the voice reads it as a letter
    1: ("soleil", "sun"), 2: ("univers", "umbrella"), 3: ("papillon", "penguin"), 4: ("éléphant", "elephant"),
    5: ("renard", "rocket"), 6: ("sushi", "sushi"), 7: ("tortue", "turtle"), 8: ("avion", "airplane"),
    9: ("rire", "rainbow"), 10: ("sourire", "smile"),
}
NUM = {"fr": ["zéro", "une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix"],
       "en": ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]}

def letters(k, lang):
    ls = list(WORD[:k])
    if len(ls) == 1: return ls[0]
    return ", ".join(ls[:-1]) + (" et " if lang == "fr" else " and ") + ls[-1]

def episode(n):
    return next(e for e in EPISODES if e[0] == n)

def ep_id(n, lang):
    return f"{n:02d}-{episode(n)[1]}-{lang}"

def script(n, lang):
    """The voice script and the shot list: [(shot, anchor phrase, hit word or None)]. The anchor is searched in the
    voice's words after the previous shot's; the hit word (inside the shot) times its main action."""
    num, cid, city_fr, city_en, kid, girl, sees, twist, nxt, voices = episode(n)
    fr = lang == "fr"
    city = city_fr if fr else city_en
    if not fr: kid = kid.replace("Grâce", "Grace")
    L = WORD[n - 1]
    sees = sees[0 if fr else 1]
    if fr:
        if n == 1:
            lines = [
                ("town", "à paris", None, "[excited] À Paris… l'école est dans la télé !"),
                ("tvsOn", "chaque matin", None, "Chaque matin, à huit heures pile, toutes les télés s'allument toutes seules…"),
                ("foxOut", "et un renard", "renard", "[whispers] et un renard sort de l'écran !"),
                ("foxHi", "c'est le renard", "maître", "[excited] C'est le renard de Petits Savants. Notre maître !"),
                ("lesson", "il nous fait", None, "Il nous fait une vraie leçon…"),
                ("remote", "puis cinq", "télécommande", "puis cinq exercices, à la télécommande !"),
                ("secret", "mais ce matin", None, "[mysterious] Mais ce matin, il a chuchoté : « J'ai un message secret pour tous les enfants du monde. Il est caché dans dix lettres… dans dix villes ! »"),
            ]
        else:
            k = n - 1
            head = (f"[excited] Épisode {n} ! Le renard cherche dix lettres pour son message secret. Il en a déjà {NUM['fr'][k]} : {letters(k, 'fr')}."
                    if n < 10 else
                    f"[excited] Dernier épisode ! Le renard a déjà neuf lettres : {letters(9, 'fr')}. Il n'en manque plus qu'une…")
            hi = twist[0] if twist else "Prête pour la toute dernière lettre ?"
            lines = [
                ("town", None, None, head),
                ("tvsOn", "et ce matin", None, f"Et ce matin, à {city}, ma télé s'est allumée toute seule…"),
                ("foxOut", "et le renard est", "renard", "[whispers] et le renard est sorti de l'écran !"),
                ("foxHi", "salut", kid.lower(), f"[excited] « Salut {kid} ! {hi} »"),
                ("lesson", "d'abord une vraie", None, "D'abord, une vraie leçon…"),
                ("remote", "puis cinq", "télécommande", "puis cinq exercices, à la télécommande !"),
            ]
        lines += [
            ("glow", "et là", "téléphone", "[mysterious] Et là… mon téléphone s'est mis à briller !"),
            ("scan", "j'ai scanné", "code", "[excited] J'ai scanné le QR code…"),
            ("slate", "il est devenu", None, "il est devenu une ardoise…"),
            ("trace", "et j'ai tracé", None, "et j'ai tracé " + ("la première lettre" if n == 1 else "la dernière lettre" if n == 10 else "la lettre")
                + (" :" if n in (1, 10) else "") + f" {L}, comme {HINT[n][0]} !"),
            ("jump", "le renard a sauté", "sauté", "Le renard a sauté si haut qu'il a traversé le toit !"),
            ("roof", "qu'il a traversé", None, ""),
        ]
        if n == 10:
            lines += [
                ("reveal", "et dans le", None, "Et dans le ciel, les dix lettres se sont allumées : S, U, P, E, R, S, T, A, R, S !"),
                ("party", "le message secret", "superstars", "[excited] « Le message secret, c'est vous : vous êtes tous des SUPERSTARS ! »"),
                ("townSees", "tout kinshasa", None, sees),
                ("noAds", "zéro pub", "aucune", "Zéro pub, aucune donnée collectée… juste des enfants qui apprennent."),
                ("bye", "merci les", None, "[laughs] « Merci les enfants ! À demain, dans la télé ! »"),
                ("cta", "petits savants", None, "[excited] Petits Savants : téléchargez-le sur Google Play, pour Android TV !"),
            ]
        else:
            first = sees.split()[0].lower() + " " + sees.split()[1].lower()
            left = 10 - n
            lines += [
                ("townSees", first, None, sees),
                ("evening", "le soir", None, "Le soir, mes parents ont vu mes progrès."),
                ("noAds", "zéro pub", "aucune", "Zéro pub, aucune donnée collectée."),
                ("bye", NUM['fr'][n] + " lettre", None, f"[laughs] « {NUM['fr'][n].capitalize()} lettre{'s' if n > 1 else ''} ! {'Plus qu’une' if left == 1 else 'Plus que ' + NUM['fr'][left]} ! »"),
                ("dive", "et il a plongé", "plongé", f"[whispers] Et il a plongé dans la télé… {nxt[0] if n > 1 else 'direction ' + nxt[0]} !"),
                ("cta", f"épisode {n + 1}", None, f"[excited] Épisode {n + 1} bientôt ! Petits Savants, sur Google Play, pour Android TV !"),
            ]
    else:
        if n == 1:
            lines = [
                ("town", "in paris", None, "[excited] In Paris… school is inside the TV!"),
                ("tvsOn", "every morning", None, "Every morning at eight sharp, every TV turns on by itself…"),
                ("foxOut", "and a fox", "fox", "[whispers] and a fox jumps out of the screen!"),
                ("foxHi", "that's the", "teacher", "[excited] That's the /pəti savɑ̃/ fox. Our teacher!"),
                ("lesson", "he gives us", None, "He gives us a real lesson…"),
                ("remote", "then five", "remote", "then five exercises, with the remote!"),
                ("secret", "but this morning", None, "[mysterious] But this morning, he whispered: \"I have a secret message for every kid in the world. It's hidden in ten letters… in ten cities!\""),
            ]
        else:
            k = n - 1
            head = (f"[excited] Episode {n}! The fox is looking for ten letters for his secret message. He already has {NUM['en'][k]}: {letters(k, 'en')}."
                    if n < 10 else
                    f"[excited] Final episode! The fox already has nine letters: {letters(9, 'en')}. Only one is missing…")
            hi = twist[1] if twist else "Ready for the very last letter?"
            lines = [
                ("town", None, None, head),
                ("tvsOn", "and this morning", None, f"And this morning, in {city}, my TV turned on by itself…"),
                ("foxOut", "and the fox", "fox", "[whispers] and the fox jumped out of the screen!"),
                ("foxHi", "hi", kid.lower(), f"[excited] \"Hi {kid}! {hi}\""),
                ("lesson", "first a real", None, "First, a real lesson…"),
                ("remote", "then five", "remote", "then five exercises, with the remote!"),
            ]
        lines += [
            ("glow", "and then", "phone", "[mysterious] And then… my phone started to glow!"),
            ("scan", "i scanned", "code", "[excited] I scanned the QR code…"),
            ("slate", "it turned into", None, "it turned into a slate…"),
            ("trace", "and i traced", None, "and I traced " + ("the very first letter" if n == 1 else "the last letter" if n == 10 else "the letter")
                + (":" if n in (1, 10) else "") + f" {L}, like {HINT[n][1]}!"),
            ("jump", "the fox jumped", "jumped", "The fox jumped so high he went through the roof!"),
            ("roof", "he went through", None, ""),
        ]
        if n == 10:
            lines += [
                ("reveal", "and up in", None, "And up in the sky, all ten letters lit up: S, U, P, E, R, S, T, A, R, S!"),
                ("party", "the secret message", "superstars", "[excited] \"The secret message is you: you're all SUPERSTARS!\""),
                ("townSees", "the whole of", None, sees),
                ("noAds", "zero ads", "no", "Zero ads, no data collected… just kids learning."),
                ("bye", "thank you", None, "[laughs] \"Thank you, kids! See you tomorrow, in the TV!\""),
                ("cta", "petits savants", None, "[excited] /pəti savɑ̃/: download it on Google Play, for Android TV!"),
            ]
        else:
            first = " ".join(w.lower() for w in sees.split()[:2])
            left = 10 - n
            lines += [
                ("townSees", first, None, sees),
                ("evening", "that night", None, "That night, my parents checked my progress."),
                ("noAds", "zero ads", "no", "Zero ads, no data collected."),
                ("bye", NUM['en'][n] + (" letter" if n == 1 else " letters"), None,
                 f"[laughs] \"{NUM['en'][n].capitalize()} letter{'s' if n > 1 else ''}! {NUM['en'][left].capitalize()} to go!\""),
                ("dive", "then he dove", "dove", f"[whispers] Then he dove into the TV… {nxt[1] if n > 1 else 'next stop, ' + nxt[1]}!"),
                ("cta", f"episode {n + 1}", None, f"[excited] Episode {n + 1} coming soon! /pəti savɑ̃/, on Google Play, for Android TV!"),
            ]
    text = "\n\n".join(l[3] for l in lines if l[3])
    shots = [(s, a, h) for s, a, h, _ in lines]
    return text, shots

def voice(n, lang):
    return episode(n)[9][0 if lang == "fr" else 1]

if __name__ == "__main__":
    import sys
    a = sys.argv[1] if len(sys.argv) > 1 else "01-paris-fr"
    n, lang = int(a[:2]), a[-2:]
    print(script(n, lang)[0])
