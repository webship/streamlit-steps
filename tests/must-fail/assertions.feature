@must-fail
Feature: Assertions that must fail
  Each scenario asserts what the test app is not, at its last step. tests/check-must-fail.js runs them and checks that
  each one fails with the message of its description and a hint, so that a step that would pass anywhere is caught.
  They change nothing the app keeps: every page starts from the same data when it loads.

  Scenario: A widget that is not there
    Fails with: The app shows no text box "Nickname".
    Given I am on "/widgets"
    When I enter "Mona" in the "Nickname" text box

  Scenario: A text box that holds something else
    Fails with: Expected the text box "Your name" to hold "Omar", but it holds "Mona".
    Given I am on "/widgets"
    When I enter "Mona" in the "Your name" text box
    Then the "Your name" text box should hold "Omar"

  Scenario: A number that is something else
    Fails with: Expected the number "Quantity" to be "9", but it is "1".
    Given I am on "/widgets"
    Then the "Quantity" number should be "9"

  Scenario: A number at its lowest
    Fails with: The number "Amount" cannot decrease: its - button is turned off at 1.
    Given I am on "/new-order"
    When I decrease the "Amount" number

  Scenario: A slider out of its range
    Fails with: The slider "Discount" cannot be set to "40": it goes from 0 to 30.
    Given I am on "/widgets"
    When I set the "Discount" slider to "40"

  Scenario: A slider somewhere else
    Fails with: Expected the slider "Discount" to be at "20", but it is at "5".
    Given I am on "/widgets"
    Then the "Discount" slider should be at "20"

  Scenario: An option a drop-down does not offer
    Fails with: The drop-down "Colour" offers no option "Purple".
    Given I am on "/widgets"
    When I pick "Purple" in the "Colour" drop-down

  Scenario: A drop-down that shows something else
    Fails with: Expected the drop-down "Colour" to show "Green", but it shows "Red".
    Given I am on "/widgets"
    Then the "Colour" drop-down should show "Green"

  Scenario: Options in another order
    Fails with: Expected the drop-down "Colour" to offer "Blue", "Green", "Red", but it offers "Red", "Green", "Blue".
    Given I am on "/widgets"
    Then the "Colour" drop-down should offer "Blue, Green, Red"

  Scenario: A multi-select that holds something else
    Fails with: Expected the multi-select "Sizes" to hold (none), but it holds "Medium".
    Given I am on "/widgets"
    Then the "Sizes" multi-select should hold nothing

  Scenario: Taking out what a multi-select does not hold
    Fails with: The multi-select "Sizes" does not hold "Small".
    Given I am on "/widgets"
    When I take "Small" out of the "Sizes" multi-select

  Scenario: A box that is not ticked
    Fails with: Expected the box "Gift wrap" to be ticked, but it is not ticked.
    Given I am on "/widgets"
    Then the "Gift wrap" box should be ticked

  Scenario: A toggle that is off
    Fails with: Expected the toggle "Express delivery" to be on, but it is off.
    Given I am on "/widgets"
    Then the "Express delivery" toggle should be on

  Scenario: A box is not a toggle
    Fails with: The app shows no toggle "Gift wrap".
    Given I am on "/widgets"
    Then the "Gift wrap" toggle should be on

  Scenario: A choice that has another option chosen
    Fails with: Expected the choice "Shipping" to be on "Pick up", but it is on "Standard".
    Given I am on "/widgets"
    Then the "Shipping" choice should be on "Pick up"

  Scenario: A choice without that option
    Fails with: The choice "Shipping" has no option "By air".
    Given I am on "/widgets"
    When I mark "By air" in the "Shipping" choice

  Scenario: A date that is another
    Fails with: Expected the date field "Delivery date" to hold "2026-02-01", but it holds "2026-01-15".
    Given I am on "/widgets"
    Then the "Delivery date" date field should hold "2026-02-01"

  Scenario: A file the uploader refused
    Fails with: Expected the uploader "Attach a file" to list "report.pdf", but it refused it
    Given I am on "/widgets"
    When I upload "report.pdf" with the "Attach a file" uploader
    Then the "Attach a file" uploader should list "report.pdf"

  Scenario: An uploader with no file
    Fails with: The uploader "Attach a file" does not list "orders.csv".
    Given I am on "/widgets"
    When I take "orders.csv" out of the "Attach a file" uploader

  Scenario: A widget that is not turned off
    Fails with: Expected the drop-down "Colour" to be turned off, but it is not turned off.
    Given I am on "/widgets"
    Then the "Colour" drop-down should be turned off

  Scenario: A message that is not there
    Fails with: Expected the success message "Order placed". The app shows
    Given I am on "/new-order"
    When I submit the form with the "Place order" button
    Then the app should show the success message "Order placed"

  Scenario: A message that is there
    Fails with: Expected no error message, but the app shows "Customer is required.".
    Given I am on "/new-order"
    When I submit the form with the "Place order" button
    Then the app should show no error message

  Scenario: An error box
    Fails with: Expected no error box, but the app shows "ZeroDivisionError: division by zero".
    Given I am on "/reports"
    When I press the "Divide the totals" button of the app
    Then the app should show no error box

  Scenario: A button the app does not show
    Fails with: The app shows no button "Delete everything".
    Given I am on "/reports"
    When I press the "Delete everything" button of the app

  Scenario: The app is not running
    Fails with: Expected the app to be running, but it is not: script state "notRunning"
    Given I am on "/reports"
    And the app has finished running
    Then the app should be running

  Scenario: A busy message that is not shown
    Fails with: Expected the busy message "Saving", but the app shows no busy message.
    Given I am on "/reports"
    Then the busy message "Saving" should be shown

  Scenario: Runs a form did not start
    Fails with: Expected the app to have run 0 time(s) since the count was noted, but it ran 1 time(s).
    Given I am on "/new-order"
    And I note how many times the app has run
    When I submit the form with the "Place order" button
    Then the app should not have run since then

  Scenario: A page the app does not have
    Fails with: The navigation of the app lists no page "Settings".
    Given I am on "/"
    When I go to the "Settings" page of the app

  Scenario: The current page is another
    Fails with: Expected the current page of the app to be "Reports", but it is "Overview".
    Given I am on "/"
    Then the current page of the app should be "Reports"

  Scenario: The pages in another order
    Fails with: Expected the app to list the pages "Overview", "Reports", but it lists
    Given I am on "/"
    Then the app should list the pages "Overview, Reports"

  Scenario: The sidebar is open
    Fails with: Expected the sidebar to be closed, but it is open.
    Given I am on "/"
    Then the sidebar should be closed

  Scenario: The sidebar does not show a text
    Fails with: Expected the sidebar to show "Delete everything", but it does not.
    Given I am on "/"
    Then the sidebar should show "Delete everything"

  Scenario: A tab that is not selected
    Fails with: Expected the tab "Stock" to be selected, but "Charts" is.
    Given I am on "/"
    Then the "Stock" tab of the app should be selected

  Scenario: A tab the app does not show
    Fails with: The app shows no tab "Forecast".
    Given I am on "/"
    When I show the "Forecast" tab of the app

  Scenario: A collapsed section does not show its text
    Fails with: Expected the section "About this data" to show "made up", but it is collapsed.
    Given I am on "/"
    Then the "About this data" section should show "made up"

  Scenario: A metric with another value
    Fails with: Expected the metric "Orders" to be "100", but it is "333".
    Given I am on "/"
    Then the "Orders" metric should be "100"

  Scenario: A metric that goes the other way
    Fails with: Expected the metric "Returns" to go up by "-2", but it goes down by "-2".
    Given I am on "/"
    Then the "Returns" metric should go up by "-2"

  Scenario: A metric the app does not show
    Fails with: The app shows no metric "Profit".
    Given I am on "/"
    Then the "Profit" metric should be "1"

  Scenario: A chart that is not there
    Fails with: The app shows no chart under the heading "Profit by month".
    Given I am on "/"
    Then the "Profit by month" chart should be shown

  Scenario: Another number of charts
    Fails with: Expected the app to show 3 chart(s), but it shows 2.
    Given I am on "/"
    Then the app should show 3 charts

  Scenario: A data grid with another number of rows
    Fails with: Expected the data grid "Sales" to have 20 row(s), but it has 24.
    Given I am on "/"
    When I show the "Data" tab of the app
    Then the "Sales" data grid should have 20 rows

  Scenario: A data grid cell with another value
    Fails with: Expected row 1 of the data grid "Sales" to show "North" in "Month", but it shows "Jan".
    Given I am on "/"
    When I show the "Data" tab of the app
    Then row 1 of the "Sales" data grid should show "North" in "Month"

  Scenario: A data grid column that is not there
    Fails with: The data grid "Sales" has no column "Profit".
    Given I am on "/"
    When I show the "Data" tab of the app
    Then row 1 of the "Sales" data grid should show "1" in "Profit"

  Scenario: A data grid on a tab that is not selected
    Fails with: The app shows no data grid under the heading "Sales".
    Given I am on "/"
    Then the "Sales" data grid should have 24 rows

  Scenario: A table row that is not there
    Fails with: The table "Products" has no row "Stapler".
    Given I am on "/"
    When I show the "Stock" tab of the app
    Then the "Products" table should show "1" for "Stapler" in "In stock"
