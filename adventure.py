from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List

StoryData = Dict[str, dict]

DEFAULT_STORY_FILE = Path(__file__).with_name("story.json")


@dataclass
class Choice:
    text: str
    next_node: str


@dataclass
class StoryNode:
    key: str
    title: str
    description: str
    choices: List[Choice] = field(default_factory=list)
    is_end: bool = False


@dataclass
class GameState:
    current_node_key: str = "start"
    inventory: List[str] = field(default_factory=list)


class AdventureGame:
    def __init__(self, story_data: StoryData) -> None:
        self.nodes = self._build_nodes(story_data)
        self.state = GameState()

    def _build_nodes(self, story_data: StoryData) -> Dict[str, StoryNode]:
        nodes: Dict[str, StoryNode] = {}

        for key, data in story_data.items():
            choices = [
                Choice(text=choice["text"], next_node=choice["next_node"])
                for choice in data.get("choices", [])
            ]

            nodes[key] = StoryNode(
                key=key,
                title=data.get("title", "Untitled"),
                description=data.get("description", ""),
                choices=choices,
                is_end=data.get("is_end", False),
            )

        return nodes

    def get_current_node(self) -> StoryNode:
        node_key = self.state.current_node_key
        node = self.nodes.get(node_key)
        if node is None:
            raise KeyError(f"Story node '{node_key}' is missing.")
        return node

    def display_current_node(self) -> None:
        node = self.get_current_node()
        print(f"\n=== {node.title} ===")
        print(node.description)

        if node.choices:
            print("\nWhat do you do next?")
            for index, choice in enumerate(node.choices, start=1):
                print(f"  {index}. {choice.text}")
            print("  q. Quit")
        else:
            print("\nThe story has reached an ending.")

    def prompt_for_choice(self, node: StoryNode) -> str:
        while True:
            answer = input("Enter the number of your choice: ").strip()
            if not answer:
                print("Please enter a number or 'q' to quit.")
                continue

            if answer.lower() in {"q", "quit", "exit"}:
                return "quit"

            try:
                selection = int(answer)
            except ValueError:
                print("Invalid input. Please enter a number corresponding to one of the choices.")
                continue

            if 1 <= selection <= len(node.choices):
                return node.choices[selection - 1].next_node

            print(f"Please choose a number between 1 and {len(node.choices)}.")

    def run(self) -> None:
        print("Welcome to the Choose Your Own Adventure game!")
        print("Type the number of your choice, or 'q' to quit at any time.")

        while True:
            node = self.get_current_node()
            self.display_current_node()

            if node.is_end or not node.choices:
                print("\nThank you for playing.")
                break

            next_node_key = self.prompt_for_choice(node)
            if next_node_key == "quit":
                print("Goodbye!")
                break

            if next_node_key not in self.nodes:
                print(f"The next story node '{next_node_key}' does not exist. The game cannot continue.")
                break

            self.state.current_node_key = next_node_key

    def add_inventory_item(self, item: str) -> None:
        if item not in self.state.inventory:
            self.state.inventory.append(item)

    def has_inventory_item(self, item: str) -> bool:
        return item in self.state.inventory


def load_story_data(path: Path) -> StoryData:
    try:
        with path.open("r", encoding="utf-8") as handle:
            return json.load(handle)
    except FileNotFoundError:
        raise FileNotFoundError(f"Could not find the story file: {path}")
    except json.JSONDecodeError as exc:
        raise ValueError(f"Story file is not valid JSON: {exc}") from exc


def main() -> None:
    story_data = load_story_data(DEFAULT_STORY_FILE)
    game = AdventureGame(story_data)
    game.run()


if __name__ == "__main__":
    main()
