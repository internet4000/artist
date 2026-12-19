# Writes lexicons/*.json, the record types of a profile (docs/atproto.md). Run after changing a type:
# python3 scripts/lexicons.py. A published field may be added to, never changed or removed.
import json, os

NS = 'com.internet4000.artist'
S = lambda desc, n=3000, **k: {'type': 'string', 'maxLength': n * 10, 'maxGraphemes': n, 'description': desc, **k}
TEXT = lambda desc: S(desc + ' Markdown.', 30000)
LIST = lambda desc, n=50, item=None: {'type': 'array', 'maxLength': n, 'items': item or S('', 300), 'description': desc}
LINKS = lambda: LIST('Addresses elsewhere: a shop, a stream, a social profile. The site shows each with its name and icon.', 50, {'type': 'string', 'format': 'uri'})
PICTURE = lambda desc: {'type': 'blob', 'accept': ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'], 'maxSize': 5000000, 'description': desc}
ALT = lambda: S('What the picture shows, for those who cannot see it.', 1000)
DATE = lambda desc: {'type': 'string', 'maxLength': 10, 'description': desc + ' YYYY, YYYY-MM or YYYY-MM-DD: only what is known.'}
SLUGS = lambda what: LIST(f'The keys of {what} of this profile.', 50, S('', 100))
ORDER = lambda: {'type': 'integer', 'minimum': 0, 'maximum': 10000, 'description': 'Its place in lists: lower first.'}
LANG = {'type': 'string', 'format': 'language', 'description': 'The language of these fields.'}

def translation(fields):
    return {'type': 'object', 'required': ['lang'], 'description': 'The fields it translates, in one more language.', 'properties': {'lang': LANG, **fields}}

def record(name, desc, key, required, props, translated=None, extra_defs=None):
    defs = {'main': {'type': 'record', 'key': key, 'description': desc, 'record': {'type': 'object', 'required': required, 'properties': props}}}
    if translated:
        props['translations'] = LIST('The same record in the profile\'s other languages.', 20, {'type': 'ref', 'ref': '#translation'})
        defs['translation'] = translation(translated)
    defs.update(extra_defs or {})
    return {'lexicon': 1, 'id': f'{NS}.{name}', 'defs': defs}

WORDS = ["skipToContent", "menu", "language", "home", "projects", "musicians", "music", "videos", "media", "dates", "about", "contact", "player", "play", "pause", "playVideo", "nowPlaying", "openPlayer", "closePlayer", "previous", "next", "shuffle", "queue", "duration", "unavailable", "playerPrivacy", "listenOn", "tracklist", "label", "album", "ep", "single", "track", "mix", "albums", "eps", "singles", "tracks", "mixes", "band", "lineup", "alias", "by", "view", "viewList", "viewGrid", "viewSlides", "latestRelease", "upcoming", "past", "noUpcoming", "noUpcomingText", "followDates", "tickets", "forOrganisers", "follow", "bookingVia", "book", "notFound", "backHome", "nextLabel", "nextHome", "nextProjects", "nextMusicians", "playsIn", "nextMusic", "nextDates", "nextAbout", "nextContact", "nothingYet"]
SECTIONS = ['home', 'projects', 'musicians', 'music', 'dates', 'about', 'contact']
section_texts = {
    'intro': TEXT('Its introduction, at the top of its page.'),
    'searchTitle': S('Its title for search engines.', 70),
    'description': S('Its description for search engines and link previews.', 300),
}
types = [
    record('profile', 'Who they are, and how their pages are arranged. One per account.', 'literal:self', ['name'], {
        'name': S('Their name, or their project\'s.', 64),
        'role': S('What they do, in a few words: "Percussionist", "Record label", "Ceramicist".', 100),
        'location': S('Where they are.', 100),
        'tagline': S('One line under the name.', 200),
        'bio': TEXT('About them.'),
        'genres': LIST('Styles, genres, techniques.', 20, S('', 60)),
        'image': PICTURE('Their photo.'),
        'imageAlt': ALT(),
        'email': S('Where to write to them; shown on the contact page.', 200),
        'links': LINKS(),
        'theme': {'type': 'object', 'description': 'Their colours, as #hex: the page, the text, the accent.', 'properties': {k: S('', 9) for k in ['paper', 'ink', 'accent']}},
        'locales': LIST('Their languages, the first being the one these fields are in.', 10, LANG),
        'sections': LIST('The menu, in order: the sections shown, each with its address and texts. Without it: music, dates, about, contact.', 10, {'type': 'ref', 'ref': '#section'}),
        'next': {'type': 'boolean', 'description': 'Each page ends with a link to the next one in the menu.'},
        'view': S('How lists of works show: grid, list or slides. Without it, visitors choose.', 10, knownValues=['grid', 'list', 'slides']),
        'words': LIST('Words of the pages said their own way: "Artists" for projects, on a label\'s profile.', 100, {'type': 'ref', 'ref': '#word'}),
    }, {
        'role': S('', 100), 'location': S('', 100), 'tagline': S('', 200), 'bio': TEXT(''), 'imageAlt': ALT(),
        'sections': LIST('The sections\' texts in this language.', 10, {'type': 'ref', 'ref': '#sectionText'}),
        'words': LIST('The same words in this language.', 100, {'type': 'ref', 'ref': '#word'}),
    }, {
        'word': {'type': 'object', 'required': ['name', 'text'], 'properties': {
            'name': S('Which word.', 40, knownValues=WORDS),
            'text': S('How they say it.', 200),
        }},
        'section': {'type': 'object', 'required': ['name'], 'properties': {
            'name': S('Which section.', 20, knownValues=SECTIONS),
            'path': S('Another address for it: "events" for dates.', 40),
            **section_texts,
        }},
        'sectionText': {'type': 'object', 'required': ['name'], 'properties': {'name': S('', 20, knownValues=SECTIONS), **section_texts}},
    }),
    record('work', 'Something they made and published: an album, an EP, a track, a mix, a film, a series, a collection.', 'any', ['title'], {
        'title': S('Its title.', 300),
        'date': DATE('When it came out.'),
        'kind': S('What it is.', 20, knownValues=['album', 'ep', 'single', 'track', 'mix', 'film', 'series', 'collection', 'object']),
        'label': S('Who published it.', 100),
        'cover': PICTURE('Its cover.'),
        'coverAlt': ALT(),
        'about': TEXT('About it: credits, story.'),
        'parts': LIST('Its tracks or parts, in order.', 200, {'type': 'ref', 'ref': '#part'}),
        'links': LINKS(),
        'player': S('A Bandcamp player\'s number (album=123), when its page can\'t say.', 40),
        'projects': SLUGS('the projects it is by'),
    }, {'title': S('', 300), 'coverAlt': ALT(), 'about': TEXT('')}, {
        'part': {'type': 'object', 'required': ['title'], 'properties': {
            'title': S('', 300), 'duration': S('As 3:14.', 10), 'links': LIST('Where this part plays on its own.', 10, {'type': 'string', 'format': 'uri'}),
        }},
    }),
    record('media', 'A video, a sound, a photo or a link, besides the works.', 'any', ['title'], {
        'title': S('Its title.', 300),
        'url': {'type': 'string', 'format': 'uri', 'description': 'A video or a sound elsewhere (YouTube, SoundCloud…), which plays in the page.'},
        'file': PICTURE('A photo.'),
        'fileAlt': ALT(),
        'date': DATE('When it was made or published.'),
        'projects': SLUGS('the projects it is by'),
    }, {'title': S('', 300), 'fileAlt': ALT()}),
    record('event', 'A date: a concert, an exhibition, a workshop.', 'any', ['date'], {
        'title': S('What it is.', 300),
        'date': DATE('Its day.'),
        'venue': S('Where.', 200), 'city': S('', 100), 'country': S('', 100),
        'url': {'type': 'string', 'format': 'uri', 'description': 'Its page, or where to get tickets.'},
        'projects': SLUGS('the projects playing'),
    }, {'title': S('', 300)}),
    record('project', 'A band, a line-up, an alias, a collective they are part of.', 'any', ['title'], {
        'title': S('Its name.', 100),
        'kind': S('What it is.', 20, knownValues=['band', 'lineup', 'alias', 'collective']),
        'tagline': S('One line about it.', 200),
        'image': PICTURE('Its photo.'), 'imageAlt': ALT(),
        'about': TEXT('About it.'),
        'links': LINKS(),
        'people': SLUGS('the people in it, in order'),
        'order': ORDER(),
    }, {'tagline': S('', 200), 'imageAlt': ALT(), 'about': TEXT('')}),
    record('person', 'Someone in their projects.', 'any', ['title'], {
        'title': S('Their name.', 100),
        'instrument': S('What they play or do.', 100),
        'image': PICTURE('Their photo.'), 'imageAlt': ALT(),
        'about': TEXT('About them.'),
        'links': LINKS(),
        'order': ORDER(),
    }, {'instrument': S('', 100), 'imageAlt': ALT(), 'about': TEXT('')}),
    record('page', 'A page of their own: in the menu, the footer, on the dates or contact page, or only at its address.', 'any', ['title'], {
        'title': S('Its title.', 300),
        'body': TEXT('Its text.'),
        'place': S('Where it is linked from.', 10, knownValues=['menu', 'dates', 'contact', 'footer', 'none']),
        'order': ORDER(),
        **{k: v for k, v in section_texts.items() if k != 'intro'},
    }, {'title': S('', 300), 'body': TEXT(''), 'searchTitle': S('', 70), 'description': S('', 300)}),
    record('follow', 'Someone whose profile they follow.', 'tid', ['subject', 'createdAt'], {
        'subject': {'type': 'string', 'format': 'did', 'description': 'Their account.'},
        'createdAt': {'type': 'string', 'format': 'datetime'},
    }),
]
os.makedirs('lexicons', exist_ok=True)
for t in types:
    with open(f"lexicons/{t['id']}.json", 'w') as f:
        f.write(json.dumps(t, ensure_ascii=False, indent='\t') + '\n')
print('\n'.join(t['id'] for t in types))
