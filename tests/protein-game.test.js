const { renderPage } = require('./helpers/domFixture');

/** Minimal 2d context stub: jsdom ships no canvas implementation. */
function stubCanvasContext() {
    const ctx = {
        fillStyle: '',
        fillRect: jest.fn(),
        clearRect: jest.fn(),
        beginPath: jest.fn(),
        arc: jest.fn(),
        fill: jest.fn(),
        closePath: jest.fn()
    };
    window.HTMLCanvasElement.prototype.getContext = jest.fn(() => ctx);
    return ctx;
}

/** Loads the inline game script of protein_game.html against a fresh DOM. */
function loadProteinGame() {
    renderPage('protein_game.html');
    let game;
    jest.isolateModules(() => {
        game = require('../protein_game.html');
    });
    return game;
}

const scoreText = () => document.getElementById('score').innerText;

describe('protein_game.html catcher game', () => {
    let ctx;
    let game;

    beforeEach(() => {
        jest.useFakeTimers();
        jest.spyOn(Math, 'random').mockReturnValue(0.9); // no spawns by default
        ctx = stubCanvasContext();
        game = loadProteinGame();
    });

    afterEach(() => {
        jest.useRealTimers();
        Math.random.mockRestore();
    });

    describe('startGame', () => {
        test('resets score and falling objects and starts the loop', () => {
            game.fallingObjects.push({ x: 0, y: 10, type: 'good' });

            game.startGame();

            expect(game.score).toBe(0);
            expect(game.fallingObjects).toEqual([]);
            expect(game.gameLoop).toBeDefined();

            jest.advanceTimersByTime(1000 / 60);
            expect(ctx.clearRect).toHaveBeenCalled();
        });

        test('does not stack loops when started twice', () => {
            const clearIntervalSpy = jest.spyOn(window, 'clearInterval');

            game.startGame();
            game.startGame();

            expect(clearIntervalSpy).toHaveBeenCalledTimes(1);
            clearIntervalSpy.mockRestore();
        });
    });

    describe('update', () => {
        beforeEach(() => {
            game.startGame();
        });

        test('moves falling objects downwards', () => {
            game.fallingObjects.push({ x: 10, y: 100, type: 'good' });

            game.update();

            expect(game.fallingObjects[0].y).toBe(103);
        });

        test('drops objects that fall past the bottom of the canvas', () => {
            game.fallingObjects.push({ x: 10, y: 399, type: 'good' });

            game.update();

            expect(game.fallingObjects).toEqual([]);
            expect(game.score).toBe(0);
        });

        test('awards 10 points for catching a good object', () => {
            game.fallingObjects.push({ x: 300, y: 340, type: 'good' });

            game.update();

            expect(game.score).toBe(10);
            expect(game.fallingObjects).toEqual([]);
            expect(scoreText()).toBe(10);
        });

        test('deducts 5 points for catching a bad object', () => {
            game.fallingObjects.push({ x: 300, y: 340, type: 'bad' });

            game.update();

            expect(game.score).toBe(-5);
            expect(scoreText()).toBe(-5);
        });

        test('ignores objects that pass beside the player', () => {
            game.fallingObjects.push({ x: 100, y: 340, type: 'good' });

            game.update();

            expect(game.score).toBe(0);
            expect(game.fallingObjects).toHaveLength(1);
        });

        test('spawns an object inside the canvas when the roll succeeds', () => {
            Math.random.mockReturnValue(0.01);

            game.update();

            expect(game.fallingObjects).toHaveLength(1);
            const spawned = game.fallingObjects[0];
            expect(spawned.y).toBe(0);
            expect(spawned.x).toBeGreaterThanOrEqual(10);
            expect(spawned.x).toBeLessThanOrEqual(590);
            expect(spawned.type).toBe('bad'); // low roll => bad object
        });

        test('spawns good objects on a high type roll', () => {
            Math.random
                .mockReturnValueOnce(0.01) // spawn check
                .mockReturnValueOnce(0.5) // x position
                .mockReturnValueOnce(0.9); // type roll

            game.update();

            expect(game.fallingObjects[0].type).toBe('good');
        });

        test('redraws the player and every falling object', () => {
            game.fallingObjects.push({ x: 10, y: 10, type: 'good' });
            game.fallingObjects.push({ x: 20, y: 20, type: 'bad' });

            game.update();

            expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 600, 400);
            expect(ctx.fillRect).toHaveBeenCalledWith(275, 325, 50, 50);
            expect(ctx.arc).toHaveBeenCalledTimes(2);
        });
    });

    test('mouse movement tracks the player horizontally', () => {
        const canvas = document.getElementById('gameCanvas');

        canvas.dispatchEvent(new window.MouseEvent('mousemove', { clientX: 123 }));

        expect(game.player.x).toBe(123);
    });
});
