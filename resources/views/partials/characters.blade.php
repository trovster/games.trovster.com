{{-- Made by scripts/characters.mjs from the games. js/characters.js swaps each picture for a model you can spin. --}}
@php($characters = [
    'thimble' => ['Thimble', 'Small, sturdy and very brave', 'a white knitted rocket with pink felt fins and two eyes at its round window'],
    'bob' => ['Bob', 'Knows he has a big head', 'a small doll with an enormous head, in a pink and white bobble hat'],
    'denim' => ['Denim', 'Goes with everything', 'a doll with plaits, in a blue and white bobble hat and denim dungarees'],
    'patch' => ['Patch', 'Always losing a stitch', 'a scruffy cream puppy with a red patch over one eye'],
    'scraps' => ['Scraps', 'Cheeky, and far from home', 'a green felt alien in the glass dome of a tin flying saucer'],
    'needle' => ['Needle', 'Always to the point', 'a hedgehog with felt spines, and a needle and thread through its green hat'],
    'pom' => ['Pom', 'Mostly fluff', 'a fluffy yellow chick in an orange and white bobble hat'],
    'tuft' => ['Tuft', 'All ears', 'a white bunny whose long ears stick up beside its green bobble hat'],
    'mitten' => ['Mitten', 'Always lands feet first', 'a grey cat with a pink heart for a nose, in a purple and yellow bobble hat'],
    'cross' => ['Cross', 'Stitched, not grumpy', 'a brown bear with crossed stitches on its cheeks'],
    'earth' => ['Earth', 'A good place to start', 'a globe with green felt land on a blue corduroy sea, hanging on a thread'],
    'mars' => ['Mars', 'Long and floaty', 'an orange felt planet covered in patches and buttons, hanging on a thread'],
    'jupiter' => ['Jupiter', 'Heavy and hungry', 'a planet of knitted cream, red and gold stripes, hanging on a thread'],
    'venus' => ['Venus', 'The wind decides', 'a black planet with glowing cracks, hanging on a thread'],
    // Hidden for now, though their models and pictures are still here:
    // 'spool' => ['Spool', 'Happy to roll along', 'a robot made from a cotton reel, with one big eye and a tin cannon'],
    // 'stitch' => ['The Runaway Stitch', 'You will never catch it', 'a loop of thick red thread with two eyes and a smile'],
])
<details class="characters">
    <summary>
        <h3 id="sewniverse-characters">Meet the characters</h3>
        <span class="characters__toggle"><x-icon name="arrow-down-01" /></span>
    </summary>
    <div class="games__disclosure-content">
        <ul data-models="{{ url('models') }}" data-fabrics="{{ url('img/fabrics') }}">
            @foreach ($characters as $id => [$name, $line, $alt])
            <li>
                <div class="characters__stage" data-character="{{ $id }}" data-name="{{ $name }}" @if (in_array($id, ['scraps', 'earth', 'mars', 'jupiter', 'venus'], true)) data-hangs @endif>
                    <img src="{{ url("img/characters/{$id}.webp") }}" alt="{{ $name }}, {{ $alt }}." width="560" height="560" loading="lazy" draggable="false" />
                </div>
                <h4>{{ $name }}</h4>
                <p>{{ $line }}</p>
            </li>
            @endforeach
        </ul>
    </div>
</details>
