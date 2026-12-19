@widgets
Feature: Widgets found by their labels
  Each widget of the Widgets page writes what it holds under it, so every change can be read back on the page.

  Background:
    Given I am on "/widgets"
    And the app has finished running

  Scenario: Text box, text area and number
    When I enter "Mona" in the "Your name" text box
    Then the "Your name" text box should hold "Mona"
    And I should see "Name: Mona"
    When I enter "Leave it at the door" in the "Notes" text area
    Then I should see "Notes length: 20"
    When I set the "Quantity" number to "7"
    Then the "Quantity" number should be "7"
    When I increase the "Quantity" number
    Then I should see "Quantity: 8"
    When I decrease the "Quantity" number
    Then the "Quantity" number should be "7"

  Scenario: Slider
    Then the "Discount" slider should be at "5"
    When I set the "Discount" slider to "12"
    Then the "Discount" slider should be at "12"
    And I should see "Discount: 12%"

  Scenario: Drop-down and multi-select
    Then the "Colour" drop-down should show "Red"
    And the "Colour" drop-down should offer "Red, Green, Blue"
    When I pick "Blue" in the "Colour" drop-down
    Then the "Colour" drop-down should show "Blue"
    And I should see "Colour: Blue"
    Then the "Sizes" multi-select should hold "Medium"
    And the "Sizes" multi-select should offer "Small, Large, Extra large"
    When I add "Large" to the "Sizes" multi-select
    Then the "Sizes" multi-select should hold "Medium, Large"
    When I take "Medium" out of the "Sizes" multi-select
    Then I should see "Sizes: Large"
    When I clear the "Sizes" multi-select
    Then the "Sizes" multi-select should hold nothing
    And I should see "Sizes: (none)"

  Scenario: Box, toggle and choice
    Then the "Gift wrap" box should not be ticked
    When I tick the "Gift wrap" box
    Then the "Gift wrap" box should be ticked
    And I should see "Gift wrap: yes"
    When I untick the "Gift wrap" box
    Then I should see "Gift wrap: no"
    When I switch on the "Express delivery" toggle
    Then the "Express delivery" toggle should be on
    And I should see "Express delivery: on"
    When I switch off the "Express delivery" toggle
    Then the "Express delivery" toggle should be off
    Then the "Shipping" choice should be on "Standard"
    When I mark "Next day" in the "Shipping" choice
    Then the "Shipping" choice should be on "Next day"
    And I should see "Shipping: Next day"

  Scenario: Date
    Then the "Delivery date" date field should hold "2026-01-15"
    When I type the date "2026-03-07" into the "Delivery date" date field
    Then the "Delivery date" date field should hold "2026-03-07"
    And I should see "Delivery date: 2026-03-07"

  Scenario: File uploader takes one file and refuses another
    When I upload "orders.csv" with the "Attach a file" uploader
    Then the "Attach a file" uploader should list "orders.csv"
    And the app should show the success message "Received orders.csv (31 bytes)"
    When I take "orders.csv" out of the "Attach a file" uploader
    Then the "Attach a file" uploader should list no file
    And the app should show no success message
    When I upload "report.pdf" with the "Attach a file" uploader
    Then the "Attach a file" uploader should refuse "report.pdf" with "files are not allowed"

  Scenario: A button runs the app with what the widgets hold
    When I enter "Mona" in the "Your name" text box
    And I press the "Say hello" button of the app
    Then the app should show the information message "Hello, Mona!"
    And the "Colour" drop-down should not be turned off
