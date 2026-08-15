const { renderPage } = require('./helpers/domFixture');

const activeScreens = () =>
    [...document.querySelectorAll('.screen.active')].map(el => el.id);

/** Loads game.js against a freshly rendered game page. */
function loadGame() {
    renderPage('food-heroes-web/index.html');
    let game;
    jest.isolateModules(() => {
        game = require('../food-heroes-web/game.js');
    });
    return game;
}

/** Flushes the setTimeout based screen transitions / animations. */
function settleTransitions() {
    jest.advanceTimersByTime(200);
}

function start(game, name = 'آرش') {
    document.getElementById('player-name').value = name;
    document.getElementById('start-btn').click();
    settleTransitions();
    return game;
}

describe('food-heroes-web/game.js', () => {
    let game;

    beforeEach(() => {
        jest.useFakeTimers();
        window.alert = jest.fn();
        game = loadGame();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    describe('GameState', () => {
        test('clamps energy between 0 and maxEnergy', () => {
            const { GameState } = game;

            GameState.updateEnergy(1000);
            expect(GameState.energy).toBe(GameState.maxEnergy);

            GameState.updateEnergy(-1000);
            expect(GameState.energy).toBe(0);

            GameState.updateEnergy(30);
            expect(GameState.energy).toBe(30);
        });

        test('clamps health between 0 and maxHealth', () => {
            const { GameState } = game;

            GameState.updateHealth(-1000);
            expect(GameState.health).toBe(0);

            GameState.updateHealth(1000);
            expect(GameState.health).toBe(GameState.maxHealth);
        });

        test('mirrors energy and health onto the status bars', () => {
            const { GameState } = game;

            GameState.energy = 0;
            GameState.health = 0;
            GameState.updateEnergy(42);
            GameState.updateHealth(13);

            expect(document.getElementById('energy-bar').style.width).toBe('42%');
            expect(document.getElementById('health-bar').style.width).toBe('13%');
        });

        test('records each lesson only once', () => {
            const { GameState } = game;

            GameState.addLesson('a');
            GameState.addLesson('a');
            GameState.addLesson('b');

            expect(GameState.lessonsLearned).toEqual(['a', 'b']);
        });
    });

    describe('scene data', () => {
        test('every scene declares a supported type and matching payload', () => {
            game.scenes.forEach(scene => {
                expect(['single-choice', 'multi-select']).toContain(scene.type);
                expect(scene.roboText).toBeTruthy();

                if (scene.type === 'single-choice') {
                    expect(scene.choices.length).toBeGreaterThan(1);
                    expect(scene.choices.filter(c => c.isCorrect)).toHaveLength(1);
                    scene.choices.forEach(choice => {
                        expect(typeof choice.energyChange).toBe('number');
                        expect(typeof choice.healthChange).toBe('number');
                        expect(choice.feedback).toBeTruthy();
                        expect(choice.lesson).toBeTruthy();
                    });
                } else {
                    const targets = scene.options.filter(o => o.isTarget).map(o => o.id);
                    expect(targets.sort()).toEqual([...scene.requiredSelections].sort());
                }
            });
        });

        test('scene ids are unique', () => {
            const ids = game.scenes.map(scene => scene.id);
            expect(new Set(ids).size).toBe(ids.length);
        });
    });

    describe('startGame', () => {
        test('refuses to start without a captain name', () => {
            document.getElementById('player-name').value = '   ';
            document.getElementById('start-btn').click();
            settleTransitions();

            expect(window.alert).toHaveBeenCalled();
            expect(activeScreens()).toEqual(['start-screen']);
        });

        test('resets state, shows the game screen and loads the first scene', () => {
            const { GameState } = game;
            GameState.energy = 5;
            GameState.health = 5;
            GameState.currentSceneIndex = 3;
            GameState.addLesson('stale');

            start(game, 'سارا');

            expect(GameState.playerName).toBe('سارا');
            expect(GameState.energy).toBe(50);
            expect(GameState.health).toBe(70);
            expect(GameState.currentSceneIndex).toBe(0);
            expect(GameState.lessonsLearned).toEqual([]);
            expect(activeScreens()).toEqual(['game-screen']);
            expect(document.getElementById('scene-number').innerText).toBe(1);
            expect(document.getElementById('guide-text').innerText)
                .toBe(game.scenes[0].roboText);
        });
    });

    describe('loadScene', () => {
        test('renders one card per choice for single-choice scenes', () => {
            start(game);

            expect(document.querySelectorAll('.choice-card'))
                .toHaveLength(game.scenes[0].choices.length);
            expect(document.querySelector('.scene-title').textContent)
                .toBe(game.scenes[0].title);
        });

        test('renders a food item per option plus a submit button for multi-select', () => {
            const multiIndex = game.scenes.findIndex(s => s.type === 'multi-select');
            start(game);
            game.GameState.currentSceneIndex = multiIndex;
            game.loadScene(multiIndex);

            expect(document.querySelectorAll('.food-item'))
                .toHaveLength(game.scenes[multiIndex].options.length);
            expect(document.querySelector('.submit-btn')).not.toBeNull();
        });

        test('is a no-op for an out-of-range index', () => {
            start(game);
            const rendered = document.getElementById('scene-container').innerHTML;

            game.loadScene(game.scenes.length);

            expect(document.getElementById('scene-container').innerHTML).toBe(rendered);
        });

        test('renders only the header for an unknown scene type', () => {
            start(game);
            const index = game.scenes.length;
            game.scenes.push({
                id: 'stub',
                title: 'stub title',
                description: 'stub description',
                roboText: 'stub guide',
                type: 'unsupported'
            });

            try {
                game.loadScene(index);

                expect(document.querySelector('.scene-title').textContent)
                    .toBe('stub title');
                expect(document.querySelectorAll('.choice-card')).toHaveLength(0);
                expect(document.querySelectorAll('.food-item')).toHaveLength(0);
            } finally {
                game.scenes.pop();
            }
        });

        test('fades the scene container in', () => {
            start(game);

            expect(document.getElementById('scene-container').style.opacity).toBe('1');
        });
    });

    describe('makeChoice', () => {
        test('applies the reward of a correct choice and stores its lesson', () => {
            start(game);
            const correct = game.scenes[0].choices.find(c => c.isCorrect);

            window.makeChoice(correct.id);
            settleTransitions();

            expect(game.GameState.energy).toBe(50 + correct.energyChange);
            expect(game.GameState.health).toBe(70 + correct.healthChange);
            expect(game.GameState.lessonsLearned).toEqual([correct.lesson]);
            expect(activeScreens()).toEqual(['result-screen']);
            expect(document.querySelector('.result-title').className)
                .toContain('success');
        });

        test('applies the penalty of a wrong choice without storing its lesson', () => {
            start(game);
            const wrong = game.scenes[0].choices.find(c => !c.isCorrect);

            window.makeChoice(wrong.id);
            settleTransitions();

            expect(game.GameState.health).toBe(70 + wrong.healthChange);
            expect(game.GameState.lessonsLearned).toEqual([]);
            expect(document.querySelector('.result-title').className)
                .toContain('danger');
            expect(document.querySelector('.result-message').textContent)
                .toBe(wrong.feedback);
        });
    });

    describe('multi-select scene', () => {
        const multiIndex = 1;

        beforeEach(() => {
            start(game);
            game.GameState.currentSceneIndex = multiIndex;
            game.loadScene(multiIndex);
        });

        test('toggleOption marks and unmarks an option', () => {
            window.toggleOption('chicken');
            expect(document.getElementById('opt-chicken').classList.contains('selected'))
                .toBe(true);

            window.toggleOption('chicken');
            expect(document.getElementById('opt-chicken').classList.contains('selected'))
                .toBe(false);
        });

        test('rewards an exact selection of the required foods', () => {
            const scene = game.scenes[multiIndex];
            scene.requiredSelections.forEach(window.toggleOption);

            window.submitMultiChoice();
            settleTransitions();

            expect(game.GameState.health).toBe(90);
            expect(game.GameState.lessonsLearned).toEqual([scene.lesson]);
            expect(document.querySelector('.result-message').textContent)
                .toBe(scene.successFeedback);
        });

        test('fails when a non-protein food is added to a complete selection', () => {
            const scene = game.scenes[multiIndex];
            scene.requiredSelections.forEach(window.toggleOption);
            window.toggleOption('cake');

            window.submitMultiChoice();
            settleTransitions();

            expect(game.GameState.health).toBe(60);
            expect(game.GameState.lessonsLearned).toEqual([]);
            expect(document.querySelector('.result-message').textContent)
                .toBe(scene.failFeedback);
        });

        test('fails on an incomplete selection', () => {
            window.toggleOption(game.scenes[multiIndex].requiredSelections[0]);

            window.submitMultiChoice();
            settleTransitions();

            expect(game.GameState.health).toBe(60);
        });

        test('clears the selection after submitting', () => {
            window.toggleOption('cake');
            window.submitMultiChoice();
            settleTransitions();

            game.loadScene(multiIndex);
            game.scenes[multiIndex].requiredSelections.forEach(window.toggleOption);
            window.submitMultiChoice();
            settleTransitions();

            expect(game.GameState.lessonsLearned)
                .toEqual([game.scenes[multiIndex].lesson]);
        });
    });

    describe('nextScene', () => {
        test('advances to the following scene', () => {
            start(game);
            window.makeChoice(game.scenes[0].choices[0].id);
            settleTransitions();

            document.getElementById('next-btn').click();
            settleTransitions();

            expect(game.GameState.currentSceneIndex).toBe(1);
            expect(activeScreens()).toEqual(['game-screen']);
            expect(document.getElementById('scene-number').innerText).toBe(2);
        });

        test('ends the game after the last scene', () => {
            const lastIndex = game.scenes.length - 1;
            start(game);
            game.GameState.currentSceneIndex = lastIndex;
            game.loadScene(lastIndex);
            window.makeChoice(game.scenes[lastIndex].choices[0].id);
            settleTransitions();

            document.getElementById('next-btn').click();
            settleTransitions();

            expect(activeScreens()).toEqual(['end-screen']);
        });
    });

    describe('endGame', () => {
        const finishWith = (energy, health) => {
            start(game);
            game.GameState.energy = energy;
            game.GameState.health = health;
            game.GameState.addLesson('lesson one');
            game.GameState.addLesson('lesson two');
            game.endGame();
            settleTransitions();
        };

        test('reports the final stats and every lesson learned', () => {
            finishWith(90, 90);

            expect(document.getElementById('final-energy').innerText).toBe('90%');
            expect(document.getElementById('final-health').innerText).toBe('90%');
            expect([...document.querySelectorAll('#lessons-list li')].map(li => li.innerText))
                .toEqual(['lesson one', 'lesson two']);
        });

        test('celebrates a healthy and energetic mission', () => {
            finishWith(90, 90);

            expect(document.getElementById('end-title').innerText).toContain('موفق');
            expect(document.getElementById('end-message').innerText)
                .toContain(game.GameState.playerName);
        });

        test('gives a middling verdict for decent health but low energy', () => {
            finishWith(20, 60);

            expect(document.getElementById('end-title').innerText).toContain('انجام شد');
        });

        test('warns when health dropped too low', () => {
            finishWith(90, 30);

            expect(document.getElementById('end-title').innerText).toContain('تلاش بیشتر');
        });

        test('does not duplicate lessons across a second run', () => {
            finishWith(90, 90);
            game.endGame();
            settleTransitions();

            expect(document.querySelectorAll('#lessons-list li')).toHaveLength(2);
        });
    });

    test('restart returns to the start screen', () => {
        start(game);
        game.endGame();
        settleTransitions();

        document.getElementById('restart-btn').click();
        settleTransitions();

        expect(activeScreens()).toEqual(['start-screen']);
    });

    test('a full happy-path playthrough ends in a successful mission', () => {
        start(game, 'کاپیتان');

        game.scenes.forEach((scene, index) => {
            if (scene.type === 'single-choice') {
                window.makeChoice(scene.choices.find(c => c.isCorrect).id);
            } else {
                scene.requiredSelections.forEach(window.toggleOption);
                window.submitMultiChoice();
            }
            settleTransitions();
            expect(activeScreens()).toEqual(['result-screen']);

            document.getElementById('next-btn').click();
            settleTransitions();
            expect(game.GameState.currentSceneIndex).toBe(index + 1);
        });

        expect(activeScreens()).toEqual(['end-screen']);
        expect(game.GameState.energy).toBe(100);
        expect(game.GameState.health).toBe(100);
        expect(game.GameState.lessonsLearned).toHaveLength(game.scenes.length);
        expect(document.getElementById('end-title').innerText).toContain('موفق');
    });
});
