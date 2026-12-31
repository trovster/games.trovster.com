{{-- The Tiny Tarmac page links here, with Big Red's sheet. The models and drawings are made by scripts/prints.py, and kits.json lists what's in each kit. --}}
@php
    ['colours' => $colours, 'kits' => $kits] = json_decode((string) file_get_contents('source/models/prints/kits.json'), true);

    // How long each takes and what it weighs are from Bambu Studio, for an A1 with the settings in the notes.
    $prints = [
        'big-red' => ['Big Red', 'Three parts. Five parcels. No suspension.', 'The truck itself, with everything aboard. The wheels don’t turn, which makes this the safest it has ever been.', '6½ hours', 164, 'Leave the parcels loose, and you can unload them. They won’t fall off by themselves, for once.'],
        'logo' => ['The Logo', 'The lamppost comes ready bent.', 'The whole logo as a sign for your shelf. The letters, the truck and the lamppost all drop into the backing, like a jigsaw that’s been in an accident.', '2½ hours', 80, 'Fit the TARMAC before the TINY. The truck goes on last, as it’s usually late.'],
        'parcel' => ['One Parcel', 'Contents: one lamppost (spare).', 'As big as the biggest box on the truck. It opens, and somebody has already ordered a replacement.', '1 hour', 21, 'The tape clips over the lid and holds it shut. No scissors needed.'],
        'christmas-parcel' => ['One Christmas Parcel', 'Do not shake.', 'The same box in its best paper. The bow lifts off, then the ribbon, then the lid. No, you can’t open it early.', '1¼ hours', 26, 'Glue the bow to the ribbon, and they come off together, ready for next year.'],
        'lamppost' => ['The Lamppost', 'Before and after.', 'There are two holes in the pavement. One is straight, for before the truck arrives, and one leans, for after.', '50 minutes', 15, 'Slide the foot on from below. The post lies on its side to print, which it’s used to.'],
        'trees' => ['Three Trees', 'Please don’t park on the grass.', 'A big one, a small one, and a pine that stacks up like paper cups. Print the leaves in green, or orange for autumn, or white if it’s been snowing.', '5 hours', 93, 'Push the trunks all the way in. They stand up without glue, unless Big Red is nearby.'],
        'odds-and-ends' => ['Street Furniture', 'More things to swerve round.', 'Two cones, a bench, a wheelie bin, a pillar box, and two parcels that somebody left on the pavement.', '2 hours', 26, 'The bench prints lying on its back. Everybody needs a rest.'],
        'town-clock' => ['The Town Clock', 'Right twice a day.', 'From the market square. It has a face on every side and they all agree with each other, which is more than the depot’s clocks do.', '2¾ hours', 64, 'It’s always ten past ten. If your parcel was due at ten, it’s only a bit late.'],
        'street' => ['Mind the Lamppost', 'You were warned. It’s written on the road.', 'A corner of town for Big Red to park on, with a kerb, a drain, a tree and one lamppost, still standing.', '5½ hours', 159, 'Big Red isn’t in this kit (see drawing 1), and drives off as soon as there’s work to do. Don’t glue the lamppost in. It’s only a matter of time.'],
        'loading-bay' => ['The Loading Bay', 'Back a bit. Bit more. Stop.', 'The end of the depot, with a dock, a canopy, and steps for whoever has to go and look at the damage.', '7 hours', 253, 'The brackets go through the warehouse from the front. Big Red isn’t in this kit: it’s drawing 1.'],
        'cottage' => ['The Cottage', 'Nobody in. Left it behind the hedge.', 'A house in its own garden, with a roof that lifts off, so that you can finally see where all the parcels go.', '10 hours', 364, 'Leave the roof loose. Glue the windows, or the draught gets in.'],
    ];
    $dioramas = ['street', 'loading-bay', 'cottage'];
    // Big Red's parts have more colours in the four-colour kit.
    $extra = static fn (array $part): string => isset($part['paint']) ? ', or with ' . \Illuminate\Support\Arr::join(array_keys(array_diff_key($part['paint'], [$part['colour'] => 0])), ', ', ' and ') : '';
    $file = static fn (string $name): string => url("models/prints/{$name}");
@endphp
<x-layout :$page title="3D Prints | Tiny Tarmac" description="Big Red, a parcel, some trees, the town and the lamppost, as low-poly models to download and 3D print. Take each one apart first, and see how it goes together." image="img/tiny-tarmac/prints/og-image.jpg" large-image style="--game-background: #26272d; --game-text: #fff6e4; --game-accent: #ffbe3d;">
<div class="prints" data-prints="{{ url('models/prints') }}">
    <section class="prints__introduction" aria-labelledby="prints-title">
        <img src="{{ url('img/tiny-tarmac/prints/logo.webp') }}" alt="" width="1100" height="564" class="prints__logo" />
        <h1 id="prints-title" class="title">Tiny Tarmac: The Prints</h1>
        <p class="tagline">Some assembly required.</p>
        <div class="games__summary">
            <p>
                Big Red has been driving into a very small town for years. Now you can have the town. Here are
                {{ count($prints) }} kits from the games to download and 3D print, each with a drawing of what goes where.
            </p>
            <p>
                They’re all to the same scale, so the truck fits the road, the parcels fit the truck, and the lamppost
                is exactly where you don’t want it. <strong>Pull them apart. It’s allowed.</strong>
            </p>
        </div>

        <div class="print print--town">
            <div class="print__paper">
                <div class="print__stage" data-print="town" data-name="the town" data-apart="0">
                    <img src="{{ url('img/tiny-tarmac/prints/town.svg') }}" alt="A drawing of the whole town: the street, the loading bay and the cottage side by side, with Big Red, the town clock and two trees." draggable="false" />
                </div>
                @include('partials.print-slider', ['name' => 'the town'])
                <p class="print__note"><strong>General arrangement.</strong> The three dioramas are {{ $kits['street']['size'][0] }} mm square and go side by side, in any order you like.</p>
            </div>
        </div>
    </section>

    <nav class="prints__register" aria-labelledby="prints-register">
        <h2 id="prints-register" class="section-title">The drawings</h2>
        <ol>
            @foreach ($prints as $slug => [$name])
            <li>
                <a href="#{{ $slug }}">
                    <img src="{{ url("img/tiny-tarmac/prints/{$slug}.svg") }}" alt="" loading="lazy" />
                    <span>{{ $name }}</span>
                </a>
            </li>
            @endforeach
        </ol>
    </nav>

    @foreach ($prints as $slug => [$name, $tagline, $about, $time, $weight, $note])
    @php($kit = $kits[$slug])
    @php($parts = array_filter($kit['parts'], static fn (array $part): bool => $part['count'] > 0))
    <article id="{{ $slug }}" class="print" aria-labelledby="{{ $slug }}-title">
        <header class="print__header">
            <div>
                <h2 id="{{ $slug }}-title" class="title">{{ $name }}</h2>
                <p class="tagline">{{ $tagline }}</p>
                <p>{{ $about }}</p>
            </div>

            <div class="print__downloads">
                @if ($slug === 'big-red')
                <a href="{{ $file('Big-Red-A1-Kit.3mf') }}" class="print__button game__button" download><x-icon name="download-01" /> Download the kit</a>
                <p>
                    Or <a href="{{ $file('Big-Red-A1-AMS-Kit.3mf') }}" download>the kit in four colours</a>, if you have
                    an AMS. It takes 28¾ hours and 452 g, as it keeps changing its mind.
                </p>
                <p>
                    Or all in one piece, with supports:<br />
                    <a href="{{ $file('Big-Red-A1.3mf') }}" download>one colour</a>,
                    <a href="{{ $file('Big-Red-A1-AMS.3mf') }}" download>four colours</a> or
                    <a href="{{ $file('Big-Red.stl') }}" download>STL</a>.
                </p>
                @else
                <a href="{{ $file("{$slug}.3mf") }}" class="print__button game__button" download><x-icon name="download-01" /> Download the kit</a>
                @endif
            </div>
        </header>

        <div class="print__paper">
            <div class="print__stage" data-print="{{ $slug }}" data-name="{{ $name }}">
                <img src="{{ url("img/tiny-tarmac/prints/{$slug}-apart.svg") }}" alt="An exploded drawing of {{ $name }}, with its parts pulled away from each other." loading="lazy" draggable="false" />
            </div>
            @include('partials.print-slider', ['name' => $name])

            <div class="print__parts">
                <table>
                    <caption>Parts list</caption>
                    <thead>
                        <tr><th scope="col">No.</th><th scope="col">Part</th><th scope="col">Qty</th><th scope="col">File</th></tr>
                    </thead>
                    <tbody>
                        @foreach ($parts as $index => $part)
                        <tr data-part="{{ $index }}">
                            <td><span class="print__number">{{ $index + 1 }}</span></td>
                            <th scope="row">
                                {{ $part['title'] }}
                                <small>
                                    <span class="print__colour" style="--colour: {{ $colours[$part['colour']] }}; --second: {{ $colours[$part['change'][1] ?? $part['colour']] }}"></span>
                                    {{ ucfirst($part['colour']) . $extra($part) }}@isset($part['change']), then {{ $part['change'][1] }} from {{ $part['change'][0] }}&nbsp;mm @endisset
                                </small>
                            </th>
                            <td>{{ $part['count'] }}</td>
                            <td><a href="{{ $file("{$part['name']}.stl") }}" aria-label="Download {{ $part['title'] }} as an STL" download>STL</a></td>
                        </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>

            <div class="print__views">
                {!! file_get_contents("resources/images/prints/{$slug}.html") !!}
            </div>

            <p class="print__note"><strong>Note.</strong> {{ $note }}</p>

            <dl class="print__details">
                <div><dt>Drawing</dt><dd>{{ $loop->iteration }} of {{ $loop->count }}</dd></div>
                <div><dt>Kind</dt><dd>{{ in_array($slug, $dioramas, true) ? 'Diorama' : 'Model' }}</dd></div>
                <div><dt>Scale</dt><dd>{{ $slug === 'logo' ? 'Shelf' : '1:50' }}</dd></div>
                <div><dt>Size</dt><dd>{{ implode(' × ', $kit['size']) }} mm</dd></div>
                <div><dt>Printing</dt><dd>About {{ $time }}</dd></div>
                <div><dt>Plastic</dt><dd>{{ $weight }} g</dd></div>
            </dl>
        </div>
    </article>
    @endforeach

    <section class="prints__notes" aria-labelledby="prints-notes">
        <h2 id="prints-notes" class="title">Before You Print</h2>
        <p class="tagline">Read this bit. The truck didn’t.</p>
        <ul>
            <li><strong>One colour at a time.</strong> Some parts have a second colour on top. Pause at the height in the parts list, change the filament, and continue the print.</li>
            <li><strong>Small printers are fine.</strong> Nothing is more than 18 cm across. A kit may need several plates, so press Arrange in your slicer after you open it.</li>
            <li><strong>No supports needed.</strong> Every part of a kit already lies the right way up. Leave it like that.</li>
            <li><strong>Ordinary settings.</strong> PLA, 0.16 mm layers, three walls and 12% infill. The times and weights are for a Bambu Lab A1.</li>
            <li><strong>A snug fit.</strong> Parts that go together have a 0.2 mm gap on each side, and a dab of glue does the rest.</li>
            <li><strong>Start with the lamppost.</strong> The models have been checked and sliced on a computer, but not printed yet. It’s the quickest way to find out how your printer feels about them.</li>
        </ul>

        <nav class="game__navigation" aria-label="Page navigation">
            <a href="{{ url('tiny-tarmac') }}" class="game__back"><x-icon name="arrow-left-02" /> More from Tiny Tarmac</a>
            <a href="#" class="games__top" aria-label="Back to top"><x-icon name="arrow-up-01" /></a>
        </nav>
    </section>
</div>

@push('scripts')
    <script type="module" src="{{ \App\Support\Asset::vite('resources/js/prints.js') }}"></script>
@endpush

</x-layout>
